module.exports = {
    apps: [
      {
        name: "tms-ai",
        script: "app.py",
        exec_mode: "fork",
        instances: 1,
        autorestart: true,
        max_restarts: 5,
        interpreter: "/var/www/html/tas-one-backend/ai_backend/venv/bin/python"
      }

    ]
}