import { MODEL } from './models';

/** The GLB for the current model (see src/models.ts and public/models/README.md). */
export const MODEL_URL = `${import.meta.env.BASE_URL}models/${MODEL.file}`;

/** Draco decoder for compressed GLBs, served locally (copied from three/examples/jsm/libs/draco/gltf). */
export const DRACO_DECODER_URL = `${import.meta.env.BASE_URL}draco/`;
