// index.js

import { get, set                                        } from "./modules/state.js";
import { fill_canvas, set_input, load_assets, play_sound } from "./modules/app.js";
import { Obj, Ring, Union                                } from "./modules/objs.js";
import { play_bop, play_thud                             } from "./modules/sfx.js";
import { Music                                           } from "./modules/music.js";

const [
  i_go_scene_1, i_loop_connector, i_looping_off, i_looping_on, i_play_off, i_play_on,
  i_go_scene_0
] = await load_assets([
  "./images/scene_0/go_scene_1.png",  
  "./images/scene_0/loop_connector.png",
  "./images/scene_0/looping_off.png",
  "./images/scene_0/looping_on.png",
  "./images/scene_0/play_off.png",
  "./images/scene_0/play_on.png",
  "./images/scene_1/go_scene_0.png"
]);

const scene_0 = (() => {
  const music = new Music("./music/baglama_0.mp3", {
    onEnded: () => {
      play_button.index = 0;
      update_canvas();
    }
  });
  const go_scene_1 = new Obj(i_go_scene_1, () => {
    play_bop();
    scene.next();
    set("scene_index", 1);
  });
  const play_button = new Ring([
    new Obj(i_play_off, () => { music.play(); play_bop(); play_button.next(); }),
    new Obj(i_play_on, () => { music.stop(); play_bop(); play_button.next(); })
  ]);
  const loop_button = new Ring([
    new Obj(i_looping_off, () => { music.loop = true; play_bop(); loop_button.next(); }),
    new Obj(i_looping_on, () => { music.loop = false; play_bop(); loop_button.next(); })
  ]);
  return new Union([ go_scene_1, play_button, loop_button, i_loop_connector ]);
})();

const scene_1 = (() => {
  return new Obj(i_go_scene_0, () => {
    play_bop();
    scene.next();
    set("scene_index", 0);
  });
})();

const scene = new Ring([ scene_0, scene_1 ]);
scene.index = get("scene_index", 0);

function input(p) {
  if (!scene.hit(p)) {
    play_thud();
  }
  update_canvas();
}

function update_canvas() {
  fill_canvas();
  scene.draw();
}

set_input(input);
update_canvas();
