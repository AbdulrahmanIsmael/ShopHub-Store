export function handleError(res, err = null) {
  console.log(err);
  res.render("404.ejs", {
    title: "Page Not Found",
  });
}

export function handleServerError(err, code, next) {
  const error = new Error(err);
  error.httpStatusCode = code;
  next(error);
}
