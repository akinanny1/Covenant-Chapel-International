
const url = "https://api.openadmindata.org/api/v1/countries/ng.json";

const response = await fetch(url);

if (!response.ok) {
  throw new Error(`Dataset request failed: ${response.status}`);
}

const result = await response.json();

console.log("TOP LEVEL:");
console.log(Object.keys(result));

console.log("\nDATA LEVELS:");
console.log(Object.keys(result.data ?? {}));

console.log("\nSAMPLE STATE:");
console.log(JSON.stringify(result.data?.state?.[0], null, 2));

console.log("\nSAMPLE LGA:");
console.log(JSON.stringify(result.data?.lga?.[0], null, 2));
console.log("\nWARD COUNT:", result.data?.ward?.length);
console.log("\nSAMPLE WARD:", JSON.stringify(result.data?.ward?.[0], null, 2));