const { readFile } = require('node:fs/promises');
const { openDatabase } = require('./database');

async function setup() {
  const database = openDatabase();
  try {
    await database.executeScript(await readFile('src/sql/schema.sql', 'utf8'));
    if (process.argv.includes('--demo')) {
      await database.executeScript(await readFile('src/sql/demo.sql', 'utf8'));
    }
  } finally {
    await database.close();
  }
}

setup().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
