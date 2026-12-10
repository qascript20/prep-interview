import {inspectText} from './content-moderation.mjs';
let raw='';for await(const chunk of process.stdin){raw+=chunk;if(raw.length>100000)process.exit(2);}
try{const values=JSON.parse(raw);if(!Array.isArray(values)||values.some(x=>typeof x!=='string'))throw new Error();const categories=[...new Set(values.flatMap(value=>inspectText(value).categories))];process.stdout.write(JSON.stringify({allowed:!categories.length,categories}));}catch{process.stderr.write('Content check unavailable.\n');process.exitCode=1;}
