const STILL = 0.0008;

export class Spring {
  target: number;
  velocity = 0;

  constructor(
    public value: number,
    private stiffness: number,
    private damping: number,
  ) {
    this.target = value;
  }

  /** Moves on by `dt` seconds. Returns whether it is still moving. */
  step(dt: number): boolean {
    this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * dt;
    this.value += this.velocity * dt;
    if (Math.abs(this.velocity) < STILL && Math.abs(this.target - this.value) < STILL) {
      this.snap(this.target);
      return false;
    }
    return true;
  }

  snap(value: number) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }
}
