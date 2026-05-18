import autocannon from "autocannon";

autocannon(
  {
    url: "http://localhost:3000/api/users/scan?page=1&limit=200",
    connections: 20,
    duration: 30,
  },
  (err, result) => {
    if (err) {
      console.log(err);
      return;
    }

    console.log("Stress Test Completed");
    console.log("Requests/sec:", result.requests.average);
    console.log("Average latency:", result.latency.average, "ms");
    console.log("Total requests:", result.requests.total);
  }
);