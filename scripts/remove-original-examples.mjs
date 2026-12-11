import { createHash } from 'node:crypto';
import { chmodSync } from 'node:fs';
import path from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';

// Byte-for-byte fingerprints of records in the original Apate starter dataset.
const originals = [
  ['abilities', 'yetenek-parkur', 'e0dedbe80789daced2ddc9f1a4ad9a54086e4618d17b962315b05910d351dcc4'],
  ['abilities', 'yetenek-saha-fisi', '348d2ba6a9e94c34b976ef1fe8402ca40ed2648134120679b263b2ddc87ca9a4'],
  ['abilities', 'yetenek-sabit-nokta', '7bdda93bf3781b33858e2bc8d69147bc76020a3c6dd27c374de8d88843fed384'],
  ['abilities', 'guc-esik-hafizasi', 'd7a1aafcf0a150de89e0bcc33ac888055900f14f59a2864daafaf2eebb75a7bd'],
  ['abilities', 'guc-kehribar-yanki', '6adca9a858f7de86f084f248f468c3f523f4d558d98a8487bf8ceba206f38201'],
  ['abilities', 'buyu-avuc-isigi', '7eab5cec9d0d7cb92be11a8e2b1b672a670bcfcafe279a116fbaffc7d0ae1057'],
  ['abilities', 'buyu-gecici-isaret', '44f4b8c349bf95ed6d7c6881826534e906ab01805acd22443d1c26bf89fd8487'],
  ['abilities', 'buyu-golge-perdesi', '5e2e6bd6c01e40c6b3f944fc5bd96e637ab375c499ff49c09a01896902a5565c'],
  ['characters', 'npc-meral-ardic', 'df86900e8db44a0bb0d67d934664ab0138556a4af45c6eae6ed926c5e927bf8e'],
  ['characters', 'npc-lalin-ayaz', 'b24aaf8b5b79f49215ca2bcfaf88a196cf8b62ac3e200a3f4eba796c237bdf0b'],
  ['characters', 'npc-saatci', 'a93ca1ceb835fe1c5e31d388b49e72cae1f242d4d75335497f20374bd2b0ab31'],
  ['classes', 'buyu-temelleri', '23ecef4bd8da3672be82f95e38eb5e950eda5baeeabaad8bb61a3093613aa498'],
  ['classes', 'ruzgar-ve-supurge', '8fb9ef7b32f172c19fdddf55998bf7336b9d82f532cce932ea494d2331f3c24c'],
  ['classes', 'iksir-atolyesi', '21fe354b5792bdffbeaf66e95a5fb366c2e435f675f5deb0fa5e1f234c6040d6'],
  ['classes', 'koruma-ve-muhurler', '84ab894b2d37bae7b7a5f22949340adb5de5c45ce8ceddbd732162ddbad408ee'],
  ['classes', 'sakli-haritalar', 'ac456ad968380f6640bbac4e8f771c1734da8a3f091a90fd4bf0017e80ba1743'],
  ['classes', 'sisevren-bitkileri', 'ff65475b5d513a866af7a8676b759d41452246ce9127e3b8f7253933e5f6c5f8'],
  ['classes', 'yanilsama-sahnesi', 'd0aca05554c49434ce30a93df7bfa83a204a2d509c96c655d6b58a8e56d63a25'],
  ['classes', 'gokgozlem', '1f445db421661525bd54439d35a8e030f0d1efd8b003ca841322aa921fc5dc8b'],
  ['exams', 'sinav-isik', 'd3fad897176f41ed8083004db0e78e19c38d696c7defc7173b20eedfb13300ba'],
  ['exams', 'sinav-ucus', 'e9d2a9306f6d7a1baf4d0256c4541bec51464a015e3fd61a525d09b53e756d15'],
  ['exams', 'sinav-harita', 'c54111f7138c46b4b630a83b744c6357fe871058ddfa760672ee30b802f4e83f'],
  ['instructors', 'meral-ardic', '3fce2e796e88eae2a07fec58460f5832ad049d0ace901421ce1c417dd2362eed'],
  ['instructors', 'bora-kirlangic', '8aa1b51a3e16ba766cafe4359a211e8d4338fc9f92f5f58c6d7b19b2ca6946f7'],
  ['instructors', 'suna-demirdag', '2768f691dd003f7e40e11f814a008611cde751acb9304dcacff7c52f850bc689'],
  ['instructors', 'ada-erdem', '80b3117fc9090a3625ecef4686116ead5fdcb5b8879718a1b5db2506d39c01b9'],
  ['instructors', 'peri-sancak', '3d612a0bc5bb1029263ec3844300cf47b28cceb95187f6070a15c4a5d66b33a1'],
  ['notes', 'not-isik-buyusu', '45867ca4add7dfdee47308ed126aeb33586a005ef2ebb688e66f3ad998048f7a'],
  ['notes', 'not-ruzgar', '9ce7a8f17f986ec8d8b1fc6d85b3c2b0b8108eb814dcb51f59f4578595dbbb61'],
  ['notes', 'not-muhurler', '5db42c720b7eed358d177a15903648b9614be1dd4eafd0f29a85bf6c6bd14095'],
  ['notes', 'not-kayip-gecit', 'a180927e39ce76c5041624e57a30e52c8627988e1e7af3ce712b73b3911a62ff'],
  ['notes', 'not-mavi-sir', '205551be6be70769ded2baa2fbb90da1d5627e950a576910a7b3a88667ed0ce2'],
  ['students', 'lalin-ayaz', 'c96b311a12045adc27db8fe66ed788335c4687372dc7c432a654fd7605bffbac'],
  ['students', 'deniz-ozgen', '0221a28eb38aab296e37793a7254dface2e9e20ef50ba5f3d0ea4b09baeee1bd'],
  ['students', 'mira-celen', '82d11a902022c105faceca3b30bd357e602d122dedee2b61e98be8c112b7ef25'],
  ['students', 'efe-tan', 'ff7f85a9d6fcfdfab599c1310069cb3e6e9fc6eaa34ee391544d04e1bda70a6c'],
  ['students', 'narin-gok', '4e34d1197ce21b84f541ee7c58c089fe15eb2f2c9d11a4402447f7d8ad5fc789'],
];

const [database, option] = process.argv.slice(2);
if (!database || (option && option !== '--apply')) {
  throw new Error('Usage: node remove-original-examples.mjs /path/to/apate.sqlite [--apply]');
}
const apply = option === '--apply';
const db = new DatabaseSync(database, { open: true, readOnly: !apply });

try {
  db.exec('PRAGMA busy_timeout = 5000');
  const find = db.prepare('SELECT data FROM records WHERE collection = ? AND id = ?');
  function classify() {
    const matching = [];
    const edited = [];
    for (const [collection, id, original] of originals) {
      const row = find.get(collection, id);
      if (!row) continue;
      const current = createHash('sha256').update(row.data).digest('hex');
      (current === original ? matching : edited).push({ collection, id });
    }
    return { matching, edited };
  }

  let result = classify();
  let backupFile = null;
  let removed = 0;
  if (apply && result.matching.length) {
    const stamp = new Date().toISOString().replaceAll(':', '-');
    backupFile = path.join(path.dirname(database), `before-example-cleanup-${stamp}.sqlite`);
    await backup(db, backupFile);
    chmodSync(backupFile, 0o600);

    db.exec('BEGIN IMMEDIATE');
    try {
      result = classify();
      const remove = db.prepare('DELETE FROM records WHERE collection = ? AND id = ?');
      for (const row of result.matching) {
        removed += Number(remove.run(row.collection, row.id).changes);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  const collectionCounts = db.prepare('SELECT collection, COUNT(*) AS count FROM records GROUP BY collection').all();
  console.log(JSON.stringify({ applied: apply, removed, unchangedExamples: apply ? 0 : result.matching.length,
    editedExamplesPreserved: result.edited, collections: collectionCounts, backupFile }, null, 2));
} finally {
  db.close();
}
