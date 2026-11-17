# Tiny local web server for the Orbit MedNova site (no install, no admin needed).
#
# Usage:  powershell -ExecutionPolicy Bypass -File serve.ps1          -> http://localhost:5173 (this computer only)
# Wi-Fi:  powershell -ExecutionPolicy Bypass -File serve.ps1 -Lan     -> phones on the same Wi-Fi can open it too,
#         so the QR code works. If Windows Firewall asks, click "Allow" for Private networks.
param([string]$Root = $PSScriptRoot, [int]$Port = 5173, [switch]$Lan)

$Root = [IO.Path]::GetFullPath($Root).TrimEnd('\') + '\'
$types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css'; '.js'='text/javascript'; '.json'='application/json';
            '.svg'='image/svg+xml'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.txt'='text/plain; charset=utf-8'; '.ico'='image/x-icon' }

$addr = if ($Lan) { [Net.IPAddress]::Any } else { [Net.IPAddress]::Loopback }
$server = New-Object Net.Sockets.TcpListener($addr, $Port)
try { $server.Start() } catch {
  Write-Host "Could not start on port ${Port}: $($_.Exception.Message)" -ForegroundColor Yellow
  Write-Host "Something else may be using it. Try:  -Port 8080" -ForegroundColor Yellow
  exit 1
}

Write-Host "Serving $Root"
Write-Host "  On this computer:  http://localhost:$Port/"
if ($Lan) {
  $ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
    Select-Object -ExpandProperty IPAddress
  foreach ($ip in $ips) {
    Write-Host "  On your Wi-Fi:     http://${ip}:$Port/" -ForegroundColor Green
    Write-Host "                     http://${ip}:$Port/head-neck.html   <- type this on your phone, or open the main page at this address and scan the QR code" -ForegroundColor Green
  }
}
Write-Host "Press Ctrl+C to stop."

while ($true) {
  $client = $server.AcceptTcpClient()
  try {
    # Browsers sometimes open a connection and send nothing; don't let that block other requests.
    if (-not $client.Client.Poll(1500000, [Net.Sockets.SelectMode]::SelectRead) -or $client.Available -eq 0) { continue }
    $stream = $client.GetStream()
    $reader = New-Object IO.StreamReader($stream, [Text.Encoding]::ASCII, $false, 8192, $true)
    $line = $reader.ReadLine()
    while ($true) { $h = $reader.ReadLine(); if ($null -eq $h -or $h -eq '') { break } }
    if (-not $line) { continue }

    $target = ($line -split ' ')[1]
    $path = [Uri]::UnescapeDataString(($target -split '[?#]')[0].TrimStart('/'))
    if ($path -eq '' -or $path.EndsWith('/')) { $path += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $Root $path))

    if ($file.StartsWith($Root, [StringComparison]::OrdinalIgnoreCase) -and (Test-Path $file -PathType Leaf)) {
      $body = [IO.File]::ReadAllBytes($file)
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $ct = if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' }
      $status = '200 OK'
    } else {
      $body = [Text.Encoding]::UTF8.GetBytes('Not found')
      $ct = 'text/plain'; $status = '404 Not Found'
    }
    $head = "HTTP/1.1 $status`r`nContent-Type: $ct`r`nContent-Length: $($body.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
    $hb = [Text.Encoding]::ASCII.GetBytes($head)
    $stream.Write($hb, 0, $hb.Length)
    $stream.Write($body, 0, $body.Length)
    $stream.Flush()
  } catch {
  } finally {
    $client.Close()
  }
}
