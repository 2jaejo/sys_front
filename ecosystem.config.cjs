
module.exports = {
  apps: [
    {
      name: "firson_front",
      script: "npm",
      args: "run dev",
      cwd: "/home/abh/firson/firson_front",
      watch: false,
      env: {
        NODE_ENV: "development",
        HOST: "0.0.0.0",
        PORT: "8100"
      }
    }
  ]
}
