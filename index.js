// index.js

import { fill_canvas, set_input, load_assets, play_sound } from "./modules/app.js";
import { gain_from_digits                                } from "./modules/helpers.js";
import { get, set                                        } from "./modules/state.js";
import { Obj, Ring, Union                                } from "./modules/objs.js";
import { play_bop, play_thud                             } from "./modules/sfx.js";
import { Music                                           } from "./modules/music.js";

const image_names_0 = [
  "go_scene_1", 
  "play_off", "play_on", "looping_off", "looping_on",
  "loop_connector", "buffering",
  "help_labels", "help_off", "help_on"
];

const image_names_1 = [
  "go_scene_0",  
  "music_off_0", "music_off_1", "music_off_2", "music_off_3", "music_off_4",
  "music_on_0", "music_on_1", "music_on_2", "music_on_3", "music_on_4",  
  "bop_off_0", "bop_off_1", "bop_off_2", "bop_off_3", "bop_on_0", "bop_on_1", "bop_on_2", "bop_on_3",
  "thud_off_0", "thud_off_1", "thud_off_2", "thud_off_3", "thud_on_0", "thud_on_1", "thud_on_2", "thud_on_3",
  "help_labels", "help_off", "help_on"
];

const [
  i_go_scene_1,
  i_play_off, i_play_on, i_looping_off, i_looping_on, 
  i_loop_connector, i_buffering,
  i_help_labels, i_help_off, i_help_on,
  i_go_scene_0,
  i_music_off_0, i_music_off_1, i_music_off_2, i_music_off_3, i_music_off_4, 
  i_music_on_0, i_music_on_1, i_music_on_2, i_music_on_3, i_music_on_4,
  i_bop_off_0, i_bop_off_1, i_bop_off_2, i_bop_off_3, 
  i_bop_on_0, i_bop_on_1, i_bop_on_2, i_bop_on_3,
  i_thud_off_0, i_thud_off_1, i_thud_off_2, i_thud_off_3, 
  i_thud_on_0, i_thud_on_1, i_thud_on_2, i_thud_on_3,
  i_volhelp_labels, i_volhelp_off, i_volhelp_on,
] = await load_assets([
  ...image_names_0.map(image_name => "./images/scene_0/" + image_name + ".png"), 
  ...image_names_1.map(image_name => "./images/scene_1/" + image_name + ".png")
]);

let buffering = false;

const music = new Music("./music/baglama_0.mp3", {
  onEnded: () => {
    play_button.index = 0;
    update_canvas();
  },
  volume: gain_from_digits(get("music_gain", "11111")),
  onBuffering: is_buffering => { buffering = is_buffering; update_canvas(); }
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
  const help_toggle = new Ring([
    new Obj(i_help_off, () => { play_bop(); help_toggle.next(); }),
    new Union([
      new Obj(i_help_on, () => { play_bop(); help_toggle.next(); }),
      i_help_labels
    ])
  ]);
  return new Union([ go_scene_1, play_toggle, loop_toggle, help_toggle, i_loop_connector ]);
})();

const scene_1 = (() => {
  function get_digit(key, i) {
    return Number(get(key)[i]);
  }
  function set_digit(key, i, value) {
    let gain = get(key);
    gain = gain.slice(0, i) + value + gain.slice(i + 1);
    set(key, gain);
  }
  const button_0 = new Ring([
    new Obj(i_music_off_0, () => { set_digit("music_gain", 0, 1); play_bop(); button_0.next(); }),
    new Obj(i_music_on_0, () => { set_digit("music_gain", 0, 0); play_bop(); button_0.next(); })
  ], { index: get_digit("music_gain", 0), f: () => music.setVolume(gain_from_digits(get("music_gain"))) });
  const button_1 = new Ring([
    new Obj(i_music_off_1, () => { set_digit("music_gain", 1, 1); play_bop(); button_1.next(); }),
    new Obj(i_music_on_1, () => { set_digit("music_gain", 1, 0); play_bop(); button_1.next(); })
  ], { index: get_digit("music_gain", 1), f: () => music.setVolume(gain_from_digits(get("music_gain"))) });
  const button_2 = new Ring([
    new Obj(i_music_off_2, () => { set_digit("music_gain", 2, 1); play_bop(); button_2.next(); }),
    new Obj(i_music_on_2, () => { set_digit("music_gain", 2, 0); play_bop(); button_2.next(); })
  ], { index: get_digit("music_gain", 2), f: () => music.setVolume(gain_from_digits(get("music_gain"))) });
  const button_3 = new Ring([
    new Obj(i_music_off_3, () => { set_digit("music_gain", 3, 1); play_bop(); button_3.next(); }),
    new Obj(i_music_on_3, () => { set_digit("music_gain", 3, 0); play_bop(); button_3.next(); })
  ], { index: get_digit("music_gain", 3), f: () => music.setVolume(gain_from_digits(get("music_gain"))) });
  const button_4 = new Ring([
    new Obj(i_music_off_4, () => { set_digit("music_gain", 4, 1); play_bop(); button_4.next(); }),
    new Obj(i_music_on_4, () => { set_digit("music_gain", 4, 0); play_bop(); button_4.next(); })
  ], { index: get_digit("music_gain", 4), f: () => music.setVolume(gain_from_digits(get("music_gain"))) });
  const go_scene_0_button = new Obj(i_go_scene_0, () => {
    play_bop();
    scene.next();
    set("scene_index", 0);
  });
  const bop_button_0 = new Ring([
    new Obj(i_bop_off_0, () => { set_digit("bop_gain", 0, 1); play_bop(); bop_button_0.next(); }),
    new Obj(i_bop_on_0, () => { set_digit("bop_gain", 0, 0); play_bop(); bop_button_0.next(); })
  ], { index: get_digit("bop_gain", 0) });
  const bop_button_1 = new Ring([
    new Obj(i_bop_off_1, () => { set_digit("bop_gain", 1, 1); play_bop(); bop_button_1.next(); }),
    new Obj(i_bop_on_1, () => { set_digit("bop_gain", 1, 0); play_bop(); bop_button_1.next(); })
  ], { index: get_digit("bop_gain", 1) });
  const bop_button_2 = new Ring([
    new Obj(i_bop_off_2, () => { set_digit("bop_gain", 2, 1); play_bop(); bop_button_2.next(); }),
    new Obj(i_bop_on_2, () => { set_digit("bop_gain", 2, 0); play_bop(); bop_button_2.next(); })
  ], { index: get_digit("bop_gain", 2) });
  const bop_button_3 = new Ring([
    new Obj(i_bop_off_3, () => { set_digit("bop_gain", 3, 1); play_bop(); bop_button_3.next(); }),
    new Obj(i_bop_on_3, () => { set_digit("bop_gain", 3, 0); play_bop(); bop_button_3.next(); })
  ], { index: get_digit("bop_gain", 3) });
  const thud_button_0 = new Ring([
    new Obj(i_thud_off_0, () => { set_digit("thud_gain", 0, 1); play_thud(); thud_button_0.next(); }),
    new Obj(i_thud_on_0, () => { set_digit("thud_gain", 0, 0); play_thud(); thud_button_0.next(); })
  ], { index: get_digit("thud_gain", 0) });
  const thud_button_1 = new Ring([
    new Obj(i_thud_off_1, () => { set_digit("thud_gain", 1, 1); play_thud(); thud_button_1.next(); }),
    new Obj(i_thud_on_1, () => { set_digit("thud_gain", 1, 0); play_thud(); thud_button_1.next(); })
  ], { index: get_digit("thud_gain", 1) });
  const thud_button_2 = new Ring([
    new Obj(i_thud_off_2, () => { set_digit("thud_gain", 2, 1); play_thud(); thud_button_2.next(); }),
    new Obj(i_thud_on_2, () => { set_digit("thud_gain", 2, 0); play_thud(); thud_button_2.next(); })
  ], { index: get_digit("thud_gain", 2) });
  const thud_button_3 = new Ring([
    new Obj(i_thud_off_3, () => { set_digit("thud_gain", 3, 1); play_thud(); thud_button_3.next(); }),
    new Obj(i_thud_on_3, () => { set_digit("thud_gain", 3, 0); play_thud(); thud_button_3.next(); })
  ], { index: get_digit("thud_gain", 3) });
  const help_toggle = new Ring([
    new Obj(i_volhelp_off, () => { play_bop(); help_toggle.next(); }),
    new Union([
      new Obj(i_volhelp_on, () => { play_bop(); help_toggle.next(); }),
      i_volhelp_labels
    ])
  ]);
  return new Union([
    go_scene_0_button, help_toggle,
    button_0, button_1, button_2, button_3, button_4, 
    bop_button_0, bop_button_1, bop_button_2, bop_button_3,
    thud_button_0, thud_button_1, thud_button_2, thud_button_3
  ]);
})();

const scene = new Ring([ scene_0, scene_1 ]);
scene.index = get("scene_index", 0);

function input(p) {
  if (!scene.hit(p)) play_thud();
  update_canvas();
}

function update_canvas() {
  fill_canvas();
  scene.draw();
  if (scene.index === 0 && buffering) i_buffering.draw();
}

set_input(input);
update_canvas();

// setTimeout(() => {
//   buffering = true; 
//   update_canvas();
// }, 3000);

// setTimeout(() => {
//   buffering = false; 
//   update_canvas();
// }, 6000);
