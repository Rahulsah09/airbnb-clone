// Load environment variables from .env ONLY in development mode
if (process.env.NODE_ENV !== "production") {
    require("dotenv").config(); // Makes variables in .env available via process.env
}

// Import Express framework
const express = require("express");

// Create an Express application instance
const app = express();

// Import Mongoose to connect and interact with MongoDB
const mongoose = require("mongoose");

// Import path module to handle file & directory paths safely
const path = require("path");

// Read MongoDB Atlas connection URL from environment variables
const dbUrl = process.env.ATLASDB_URL;

// Import middleware to support PUT & DELETE requests from HTML forms
const methodOverride = require("method-override");

// Import ejs-mate to enable layouts and template inheritance in EJS
const ejsMate = require("ejs-mate");   

// Import custom error class for centralized error handling
const ExpressError = require("./utils/ExpressError.js");

// Import session middleware to maintain user sessions
const session = require("express-session");

// Import MongoDB-backed session store for persistent sessions
const MongoStore = require("connect-mongo").default;

// Import route handlers for listings-related routes
const listingsRouter = require("./routes/listing.js");

// Import route handlers for reviews-related routes
const reviewsRouter = require("./routes/review.js");

// Import route handlers for user authentication routes
const userRouter = require("./routes/user.js");

// Import flash middleware to send one-time messages (success/error)
const flash = require("connect-flash");

// Import Passport.js for authentication
const passport = require("passport");

// Import Passport Local Strategy for username/password login
const LocalStrategy = require("passport-local");

// Import User model for authentication and database operations
const User = require("./models/user.js");

// Register ejs-mate as the rendering engine for .ejs files (enables layouts)
app.engine("ejs", ejsMate);

// Set EJS as the default view engine for rendering templates
app.set("view engine", "ejs");

// Define the directory where EJS template files are located
app.set("views", path.join(__dirname, "views"));

// Parse incoming form data (req.body) from POST requests
app.use(express.urlencoded({ extended: true }));

// Allow HTML forms to simulate PUT & DELETE requests using ?_method=
app.use(methodOverride("_method"));

// Serve static files (CSS, JS, images) from the public directory
app.use(express.static(path.join(__dirname, "/public")));


const store = MongoStore.create({
    mongoUrl: dbUrl,
    crypto: {
        secret: process.env.SECRET ,
    },
    touchAfter: 24*3600,
});

store.on("error", ()=> {
    console.log("ERROR in MONGO SESSION STORE", err);
});

const sessionOptions = {
    store,
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
    },
};

// app.get("/", (req, res) => {
//     res.send("hi, i am root");
// });



app.use(session(sessionOptions));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser()); // user ke session data ko store karke rakhna 
passport.deserializeUser(User.deserializeUser()); // user ke data ko remove krna when there session close

main()
    .then(() => {
        console.log("connected to db");
    })
    .catch((err) => console.log(err));

async function main() {
    await mongoose.connect(dbUrl);
}

app.use((req,res,next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user;
    next();
})


app.use("/listings", listingsRouter);
app.use("/listings/:id/reviews", reviewsRouter);
app.use("/", userRouter);


app.all("/*splat", (req, res, next) => {
    next(new ExpressError(404, "page not found"));
});

app.use((err, req, res, next) => {
    let { statusCode = 500, message = "something went wrong!" } = err;
    res.status(statusCode).render("error.ejs", { message });
});

app.listen(8080, () => {
    console.log("server is listening to port 8080");
});
