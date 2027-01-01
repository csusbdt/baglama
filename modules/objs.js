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
      this.#f?.(this);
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
  constructor(objs, options = {}) {
    this.#objs = objs;
    this.#f = options.f ?? null;
    this.#index = options.index ?? 0;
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
    this.#objs[this.#index]?.draw(); 
  }
  hit(p) {
    if (this.#objs[this.#index]?.hit(p)) {
      this.#f?.();
      return true;
    }
    return false;
  }
}

export class Union {
  #objs;
  #f;
  #x = 9;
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

// export class Option {
//   #off_ons;
//   #index;
//   constructor(off_ons, index = 0) {
//     this.#off_ons = off_ons;
//     this.#index = index;
//   }
//   get index() { return this.#index; }
//   set index(value) { this.#index = value; }
//   get max_index() { return this.#off_ons.length - 1; }
//   draw() {
//     this.#off_ons.forEach((off_on, i) => {
//       if (i !== this.#index) off_on.off.draw();
//     })
//     this.#off_ons[this.#index].on.draw();
//   }
//   hit(p) { 
//     for (let i = 0; i < this.#off_ons.length; ++i) {
//       if (i === this.#index) continue;
//       const off_on = this.#off_ons[i];
//       if (off_on.off.hit(p)) {
//         off_on.f?.();
//         this.#index = i;
//         return true;
//       }
//     }
//     return false;
//   }
// }
