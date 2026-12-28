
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

app.set("trust proxy", 1);
app.use(express.json());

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
        secure: true,
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    }
}));

app.use(express.static(path.join(__dirname, "public")));

app.use("/api/analyze", analyzeRoute);
app.use("/api/upload", uploadRoute);
app.use("/api/register", registerRoute);
app.use("/api/login", loginRoute);
app.use("/api/results", resultsRoute);
app.use("/api/auth", authRoute);

// Export Express application for Vercel
module.exports = app;
