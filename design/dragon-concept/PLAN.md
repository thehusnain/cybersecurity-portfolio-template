# Sheriff's portfolio redesign

[Open the storyboard](./storyboard.png). The large frame is the opening screen. The three smaller frames are later camera positions. The portrait and paper in the concept are illustrative. The site will use the existing portraits and original evidence.

## Scroll sequence

| Section | Dragon and camera | What visitors can do |
| --- | --- | --- |
| About | A close three-quarter view places the coiled dragon on the right. Its amber eye catches the light as the head turns. | Read Sheriff's introduction. Hover over the existing Mr. Robot-inspired persona to reveal the real portrait, or activate the portrait by tap or keyboard. Jump directly to Honors. |
| Honors | The neck rises. The camera tracks sideways into profile and settles while the awards are on screen. | See three placements together. Open the original award or scoreboard from each entry. |
| Certificates | The camera follows the spine down to a reading surface. Hold this composition while someone browses. | Select training, CTF certificates, or internships. Preview a legible document and open its original. Add the supplied L3m0n CTF 2026 PDF with a thumbnail rendered from its first page. |
| CTFs | Pull overhead as the long body uncoils along the edge of the frame. | Compare event, solo or team entry, placement, and points or solves where documented. Open a row for a scoreboard or certificate. |
| Projects | Track along the tail, then pull back to leave space for project detail. | Lead with VenueRelay and connect it to the hackathon award. Feature WriteupForge and The Last Evidence, with the full existing project index below. |
| Ping | End wide, with the dragon coiled on a distant ridge. | Reach Sheriff using the existing contact links. |

## Honor records

- **2nd, Build for Campus Hackathon.** Fsociety earned the web and mobile development award for VenueRelay. Use the award PDF.
- **4th, Ignite workshop.** Name the workshop explicitly so its placing is clear. Link the existing workshop evidence.
- **7th, international solo CTF.** The portfolio currently records seventh in Pointer Overflow on the November 19 scoreboard, with 69 solves and 8,648 points. Preserve the date and distinguish this standing from a final result unless the final results or a different event are identified.

## Build the dragon and its movement

1. Sculpt the head, jaw, cheek plates, swept horns, and long tapering body in Blender. Check front, profile, and overhead silhouettes against the supplied reference. Use roughness variation across blue-black scales and weathered horn, with deeper creases along the inside of the coil. Bake fine surface detail into textures for the web model.
2. Rig the jaw and neck separately and weight the long body to a chain of bones. Animate a single sequence from rest through head lift, uncoiling, turn, and settling. Offset each bend down the spine so the head leads and the tail follows. Export a rigged GLB with the animation clip.
3. Use one persistent Three.js canvas behind the HTML. Measure each chapter's actual bounds and map scroll position to the animation clip time, camera position, and look-at target. A pause in scrolling holds the pose. Reversing retraces the same movement. Leave intervals with a steady camera wherever visitors read evidence. Navigation anchors should seek to the same pose as scrolling.
4. Frame the dragon separately for narrow screens, cap render resolution, and load the opening still before 3D assets. Provide a still from the same camera for reduced motion or unavailable WebGL. Keep the existing spider component, art, and behavior intact.
5. Verify the first moving prototype on desktop and touch before detailing every chapter. Check the jaw and coil in profile, reverse scroll, anchor jumps, scroll exit after the archive, readable evidence, focus return after closing a preview, and access to Ping with reduced motion.

The motion references informed the use of a persistent subject, chapter keyframes, and changes of camera distance. The supplied dragon image sets the anatomy and surface direction. The quieter mountain background is a proposed design choice so the awards and portfolio text remain readable.
