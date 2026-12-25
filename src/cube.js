// One of the six sides of a cube camera, so that a picture of the surroundings can be taken over several frames; the last side also makes the smaller copies
export function cubeSide(cam, r, scene, i, lod = 0) {
  if (cam.coordinateSystem !== r.coordinateSystem) { cam.coordinateSystem = r.coordinateSystem; cam.updateCoordinateSystem(); }
  cam.updateMatrixWorld(); const t = cam.renderTarget, mips = t.texture.generateMipmaps, old = r.getRenderTarget();
  t.texture.generateMipmaps = mips && i === 5; r.setRenderTarget(t, i, lod); r.render(scene, cam.children[i]); t.texture.generateMipmaps = mips; r.setRenderTarget(old);
}
