const requireSignin = require("./requireSignin");

// Like requireSignin, but it never blocks the request.
// If a valid token is sent, req.auth is filled in (id + role).
// If there is no token, or it is invalid, the request continues as a guest.
const optionalSignin = (req, res, next) => {
    if (!req.get("Authorization")) return next();

    const guestRes = {
        status() { return this; },
        json() { delete req.auth; next(); }
    };
    return requireSignin(req, guestRes, next);
};

module.exports = optionalSignin;
