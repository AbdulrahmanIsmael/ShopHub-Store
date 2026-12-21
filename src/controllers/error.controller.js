// get the error page
export const getNotFoundPage = (req, res) => {
  res.status(404).render("404.ejs", {
    title: "Page Not Found",
  });
};

export const getServerErrorPage = (req, res) => {
  return res.status(500).render("500.ejs", {
    title: "Error - Working on it...",
  });
};
