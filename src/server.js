import { port, mongodbUri, sessionSecret } from "./config/env.js";

import express from "express";
import process from "node:process";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "url";

import csrf from "@dr.pogodin/csurf";

import session from "express-session";
import connectMongoDBSession from "connect-mongodb-session";
import flash from "connect-flash";
import multer from "multer";

import mongoose from "mongoose";

import User from "./models/user.model.js";

import adminRouter from "./routes/admin.routes.js";
import productsRouter from "./routes/products.routes.js";
import shopRouter from "./routes/shop.routes.js";
import authRouter from "./routes/auth.routes.js";

import {
  getNotFoundPage,
  getServerErrorPage,
} from "./controllers/error.controller.js";
import { handleServerError } from "./utils/errorHandler.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isRunDirectly = import.meta.url === pathToFileURL(process.argv[1]).href;

const MongoDbSession = connectMongoDBSession(session);

// initialize session store for MongoDB
const store = new MongoDbSession({
  uri: mongodbUri,
  databaseName: "shop", // used in case db name not in the uri string
  collection: "sessions",
});

// multer storage configuration
const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const imagesDir = path.join(__dirname, "images");

    if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir);

    cb(null, imagesDir);
  },
  filename: (req, file, cb) => {
    const hash = new Date().toISOString().replace(/:/g, "-");
    cb(null, `${hash}_${file.originalname}`);
  },
});

// getting csrf middleware for configuring csrf
const csrfProtection = csrf.default ? csrf.default() : csrf();

// EJS configuration
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// body parser for forms
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
// multer configuration for image file input
app.use(
  multer({
    storage: imageStorage,
    fileFilter: (req, file, cb) => {
      if (
        file.mimetype === "image/png" ||
        file.mimetype === "image/jpg" ||
        file.mimetype === "image/jpeg"
      )
        return cb(null, true);
      cb(null, false);
    },
  }).single("productImage"),
);

app.use(express.static(path.join(__dirname, "..", "public")));
app.use(express.static(path.join(__dirname, "images")));

// initiale express session middleware
app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: store, // changing store from the default (memory) to the database using connect-mongodb-session package
  }),
);
// using csrf protection middleware
app.use(csrfProtection);
// initialize flash session
app.use(flash());

// retreive user from session on every request
app.use(async (req, res, next) => {
  const userId = req.session.userId;
  if (!userId) {
    return next();
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return next();
    }
    req.user = user;
    return next();
  } catch (err) {
    handleServerError(err, 500, next);
  }
});

// production middleware - not running on local dev
if (!isRunDirectly) {
  app.use(async (req, res, next) => {
    try {
      // connect to mongoose database
      await mongoose.connect(mongodbUri);
      console.log("Connected to MongoDB");
      next();
    } catch (err) {
      handleServerError(err, 500, next);
    }
  });
}

app.use((req, res, next) => {
  res.locals.isAuth = req.session.isLoggedIn;
  res.locals.csrfToken = req.csrfToken();

  next();
});
// Routes
app.use("/admin", adminRouter);
app.use(productsRouter);
app.use(shopRouter);
app.use(authRouter);

// 500 handler
app.get("/server-error", getServerErrorPage);

// 404 handler
app.use(getNotFoundPage);

// eslint-disable-next-line
app.use((error, req, res, next) => {
  res.status(500).render("500.ejs", {
    title: "Error - Working on it...",
  });
});

// Local development only.
if (isRunDirectly) {
  try {
    await mongoose.connect(mongodbUri, {
      dbName: "shop",
    });

    app.listen(port, "0.0.0.0", () => {
      console.log(`Server is running on port ${port}`);
      console.log(`http://localhost:${port}`);
    });
  } catch (err) {
    throw new Error(err);
  }
}

// Required for Vercel
export default app;
