import { config } from "zod";

// Zod tries out eval as soon as a schema is made, to build faster checks. The security policy refuses it and counts the try as a violation.
// Every schema file imports this first, because no one file is sure to run first. Re-exporting `z` from here instead would put all of Zod in the first load.
config({ jitless: true });
