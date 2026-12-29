export async function charge(amount, token) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch("https://pay.example/v1/charges", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount }),
      });
      if (!res.ok) throw new Error(`charge failed: ${res.status}`);
      return res.json();
    } catch (cause) {
      if (attempt === 2) throw cause;
      await new Promise((resolve) => setTimeout(resolve, 20 * 2 ** attempt));
    }
  }
}
