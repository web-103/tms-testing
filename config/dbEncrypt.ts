import { encrypt } from "./encrypt";

const valuesToEncrypt = {
  demo:"demo"
};

console.log("Encrypted Values:\n");

for (const [key, value] of Object.entries(valuesToEncrypt)) {
  const enc = encrypt(value);
  console.log(`${key} = ${enc.data}`);
}
