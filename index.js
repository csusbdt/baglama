// index.js

import { get, set                                        } from "./modules/state.js";
import { fill_canvas, set_input, load_assets, play_sound } from "./modules/app.js";
import { Obj, Ring, Union                                } from "./modules/objs.js";
import { play_bop, play_thud                             } from "./modules/sfx.js";
import { Music                                           } from "./modules/music.js";

const [
  i_go_scene_1, i_loop_connector, i_looping_off, i_looping_on, i_play_off, i_play_on,
  i_go_scene_0, i_labels, 
  i_half_off, i_half_on, i_quarter_off, i_quarter_on, i_eighth_off, i_eighth_on,
  i_sixteenth_off, i_sixteenth_on, i_thirtysecond_off, i_thirtysecond_on
] = await load_assets([
  "./images/scene_0/go_scene_1.png",  
  "./images/scene_0/loop_connector.png",
  "./images/scene_0/looping_off.png",
  "./images/scene_0/looping_on.png",
  "./images/scene_0/play_off.png",
  "./images/scene_0/play_on.png",
  "./images/scene_1/go_scene_0.png",
  "./images/scene_1/labels.png",
  "./images/scene_1/half_off.png",
  "./images/scene_1/half_on.png",
  "./images/scene_1/quarter_off.png",
  "./images/scene_1/quarter_on.png",  
  "./images/scene_1/eighth_off.png",
  "./images/scene_1/eighth_on.png",
  "./images/scene_1/sixteenth_off.png",
  "./images/scene_1/sixteenth_on.png",
  "./images/scene_1/thirtysecond_off.png",
  "./images/scene_1/thirtysecond_on.png"  
]);

const music = new Music("./music/baglama_0.mp3", {
  onEnded: () => {
    play_button.index = 0;
    update_canvas();
  },
  volume: gain_from_digits(get("music_gain", "11111"))
});

const scene_0 = (() => {
  const go_scene_1 = new Obj(i_go_scene_1, () => {
    play_bop();
    scene.next();
    set("scene_index", 1);
  });
  const play_toggle = new Ring([
    new Obj(i_play_off, () => { music.play(); play_bop(); play_toggle.next(); }),
    new Obj(i_play_on, () => { music.stop(); play_bop(); play_toggle.next(); })
  ]);
  const loop_toggle = new Ring([
    new Obj(i_looping_off, () => { music.loop = true; play_bop(); loop_toggle.next(); }),
    new Obj(i_looping_on, () => { music.loop = false; play_bop(); loop_toggle.next(); })
  ]);
  return new Union([ go_scene_1, play_toggle, loop_toggle, i_loop_connector ]);
})();

const scene_1 = (() => {
  function gain_from_digits(digits) {
    let gain = 0;
    for (let i = 0; i < digits.length; ++i) {
      if (digits[i] === 1) gain += Math.pow(.5, i + 1);
    }
    return gain;
  }
  function get_gain_digit(i) {
    return get("music_gain")[i];
  }
  function set_gain_digit(i, value) {
    let music_gain = get("music_gain");
    music_gain = music_gain.slice(0, i) + value + music_gain.slice(i + 1);
    set("music_gain", music_gain);
    music.setVolume(gain_from_digits(music_gain));
  }
  const half_button = new Ring([
    new Obj(i_half_off, () => { set_gain_digit(0, 1); play_bop(); half_button.next(); }),
    new Obj(i_half_on, () => { set_gain_digit(0, 0); play_bop(); half_button.next(); })
  ]);
  const quarter_button = new Ring([
    new Obj(i_quarter_off, () => { set_gain_digit(1, 1); play_bop(); quarter_button.next(); }),
    new Obj(i_quarter_on, () => { set_gain_digit(1, 0); play_bop(); quarter_button.next(); })
  ]);
  const eighth_button = new Ring([
    new Obj(i_eighth_off, () => { set_gain_digit(2, 1); play_bop(); eighth_button.next(); }),
    new Obj(i_eighth_on, () => { set_gain_digit(2, 0); play_bop(); eighth_button.next(); })
  ]);
  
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
