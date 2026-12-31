import { broom as broomTool } from '../../tools/broom.js';
import { mop as mopTool } from '../../tools/mop.js';

/** Le vrai outil du joueur, debout, avec un manche raccourci. */
const upright = (tool) => ({
  build(materials, random) {
    const { group, handle, fibers, root } = tool.build(materials, random);
    fibers.position.y = root;
    handle.scale.y = 0.48;
    return group;
  },
  widen: 0.18,
  grow: 0.03,
});

export const broom = upright(broomTool);
export const mop = upright(mopTool);
