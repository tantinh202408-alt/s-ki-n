import nodeCrypto from "crypto";

export const crypto = {
  randomInt: (min: number, max: number): number => {
    return nodeCrypto.randomInt(min, max);
  },
  randomBytes: (size: number): Buffer => {
    return nodeCrypto.randomBytes(size);
  },
};
