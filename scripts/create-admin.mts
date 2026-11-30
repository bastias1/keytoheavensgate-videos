import { createInterface } from "node:readline";
import { auth, placeholderEmail } from "@/lib/auth";

// Reading lines through an iterator works both when typed and when piped in.
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
const ask = async (prompt: string) => {
  process.stdout.write(prompt);
  return String((await lines.next()).value ?? "").trim();
};

const username = await ask("Admin username: ");
// Hide the password as it's typed (readline has no built-in option for this).
(rl as unknown as { _writeToOutput: () => void })._writeToOutput = () => {};
const password = await ask("Password (hidden, 8+ characters): ");
rl.close();
process.stdout.write("\n");

await auth.api.createUser({
  body: { email: placeholderEmail(username), password, name: username, role: "admin", data: { username } },
});
console.log(`Admin "${username}" created.`);
process.exit(0);
