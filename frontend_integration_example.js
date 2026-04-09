// Example frontend call for a wheel later:
async function validateLicenseWithBackend(key) {
  const res = await fetch("https://YOUR-VALIDATOR-DOMAIN.com/validate-license", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      key,
      productCode: "blue"
    })
  });

  const data = await res.json();
  return !!data.valid;
}
