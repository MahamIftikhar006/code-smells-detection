
let express = require("express");
let path = require("path");
require("dotenv").config();

let session = require("express-session");
let PgSession = require("connect-pg-simple")(session);

let pool = require("./backend/config/db");

let analyzeRoute = require("./backend/routes/analyze");
let uploadRoute = require("./backend/routes/upload");
let registerRoute = require("./backend/routes/register");
let loginRoute = require("./backend/routes/login");
let resultsRoute = require("./backend/routes/results");
let authRoute = require("./backend/routes/auth");

let app = express();
let PORT = process.env.PORT || 3000;

app.use(express.json());

// Session configuration
app.use(session({
    store: new PgSession({
        pool: pool,
        createTableIfMissing: true
    }),

    secret: process.env.SESSION_SECRET,

    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// Frontend files
app.use(express.static(path.join(__dirname, "public")));

// API Routes
app.use("/api/analyze", analyzeRoute);
app.use("/api/upload", uploadRoute);
app.use("/api/register", registerRoute);
app.use("/api/login", loginRoute);
app.use("/api/results", resultsRoute);
app.use("/api/auth", authRoute);

// Database connection test
pool.query("SELECT NOW()")
    .then(function (result) {
        console.log("Database connected successfully!");
    })
    .catch(function (error) {
        console.log("Database connection error:", error.message);
    });

// Start server
app.listen(PORT, function () {
    console.log("Server running at http://localhost:" + PORT);
});
