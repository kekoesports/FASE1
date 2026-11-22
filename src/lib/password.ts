import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
}
export async function verifyPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const a = Buffer.from(hash, "hex");
  const b = await new Promise<Buffer>((resolve,reject)=>scrypt(pw,salt,64,(err,key)=>err?reject(err):resolve(key)));
  return a.length === b.length && timingSafeEqual(a, b);
}
