export async function verifyDestination(destination) {
  const response = await fetch(new URL("/write-permission", destination));
  if (!response.ok) throw new Error(`destination verification failed: ${response.status}`);
}
