import { mkdir, writeFile } from 'node:fs/promises';
import { lexicon } from '../src/content/lexicon.ts';
import { entryCopy, languages } from '../src/content/copy.ts';
import { sources } from '../src/content/sources.ts';
import { lessonCopy, primer, questions, readings } from '../src/content/lessons.ts';

const dir=new URL('../dist/data/',import.meta.url);
await mkdir(dir,{recursive:true});
await writeFile(new URL('arrakis.json',dir), JSON.stringify({
  version:1,languages,sources,entries:lexicon,copy:entryCopy,collections:lessonCopy,primer,questions,readings,
})+'\n');
