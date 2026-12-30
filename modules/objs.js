// modules/objs.js

export class Obj {
  #image;
  #f;
  constructor(image = null, f = null) {
    this.#image = image;
    this.#f = f;
  }
  draw() { this.#image?.draw(); }
  hit(p) { 
    if (this.#image?.hit(p)) {
      this.#f?.();
      return true;
    } else {
      return false;
    }
  }
}

export class Ring {
  #objs;
  #f;
  #index;
  constructor(objs, f = null) {
    this.#objs = objs;
    this.#f = f;
    this.#index = 0;
  }
  get index() { return this.#index; }
  set index(value) { this.#index = value; }
  next() { 
    if (++this.#index === this.#objs.length) {
      this.#index = 0;
    }
  }
  prev() { 
    if (--this.#index < 0) {
      this.#index = this.#objs.length - 1;
    }
  }
  draw() { 
    this.#objs[this.#index].draw(); 
  }
  hit(p) {
    if (this.#objs[this.#index].hit(p)) {
      this.#f?.();
      return true;
    }
    return false;
  }
}

export class Union {
  #objs;
  #f;
  constructor(objs, f = null) {
    this.#objs = objs;
    this.#f = f;
  }
  draw() { 
    this.#objs.forEach(obj => obj.draw()); 
  }
  hit(p) {
    if (this.#objs.some(obj => obj.hit(p))) {
      this.f?.();
      return true;
    }
    return false;
  }
}
