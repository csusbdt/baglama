// modules/state.js

import { APP } from "./app.js";

let state = null;

const initial_state = {
  version: '0'
};

function save_state() {
  localStorage.setItem(APP, JSON.stringify(state));
}

if (localStorage.getItem(APP) === null) {
  state = structuredClone(initial_state);
  save_state();		
} else {
  state = JSON.parse(localStorage.getItem(APP));
  if (state.version !== initial_state.version) {
    state = structuredClone(initial_state);
    save_state();		
    location.replace(window.location.origin + "/" + APP + "/" + window.location.search); 
  }
}

export function get(key, default_value) {
  if (!(key in state)) { 
    state[key] = default_value; 
    save_state(); 
  }
  return state[key];
}

export function set(key, value = true) {
  state[key] = value;
  save_state();
  return value;
}
