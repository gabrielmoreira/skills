export async function runImport(resources) {
  const stream = await resources.openStream();
  const transaction = await resources.begin();
  try {
    for await (const row of stream.rows()) await transaction.insert(row);
    await transaction.commit();
  } finally {
    await transaction.close();
    await stream.close();
  }
}
