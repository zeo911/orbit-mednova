import { LAYER_BY_ID, infoOf } from '../anatomy/data';
import { useStore } from '../store';

/** Name that follows the mouse while hovering a structure. */
export function Tooltip() {
  const hovered = useStore((s) => s.hovered);
  const pos = useStore((s) => s.hoverPos);
  const rig = useStore((s) => s.rig);
  const hide = useStore((s) => s.quiz.active || s.arMode);
  if (!hovered || !pos || !rig || hide) return null;
  const lid = rig.layerOf(hovered);
  return (
    <div className="tip" style={{ left: pos.x, top: pos.y }}>
      {infoOf(hovered).name}
      {lid && <small>{LAYER_BY_ID[lid].label}</small>}
    </div>
  );
}
