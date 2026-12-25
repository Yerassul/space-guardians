# Models made in Blender

`sgkit.py` is the kit: hulls, wings, sunken panels, one unwrap, a baked picture of shade, and a small packed file for the game.
`scout.py` and `citadel.py` describe one model each. They work in the game's axes: x right, y up, -z forward.

In Blender 5.1 or newer, with `sgkit.py` loaded as the module `sgkit`:

    M = build(); sgkit.finish(M); sgkit.bake(M); answer = {'SGPACK': sgkit.pack(M)}

Save the answer as json and run `python3 tools/unpack-blender.py answer.json`. It writes `js/models/<name>.js` and
`assets/models/<name>.jpg`. Then name the model in `FILES` of `js/models.js`.
Bake settings: scout as they are; citadel `near=1.2, far=14, edge=.12, ground=0`, margin `.0025`.

The other models: `sgfleet.py`, `sgfleet2.py` (eight ships), `sgplace.py` (pieces for places), `sgwar.py` (fort, guns), `sgland1.py` to `sgland3.py` (kits of the nine planets).
Load them as modules in this order: sgkit, sgfleet, sgfleet2, sgplace, sgwar, sgland1, sgland2, sgland3. A kit is baked with

    P = sgland2.KITS['magma']().done(1024, 16, near=.5, far=3, edge=.05); result = {'SGPACK': P}

js/sites.js places the pieces of a kit on the ground of each planet.
