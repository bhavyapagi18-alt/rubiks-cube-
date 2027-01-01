declare module '*/kociemba.js' {
  export default class Cube {
    static initSolver(): void;
    static fromString(facelets: string): Cube;
    solve(): string;
    move(algorithm: string): void;
    asString(): string;
  }
}
