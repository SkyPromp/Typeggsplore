const response = await fetch("https://api.typegg.io/v1/oauth/token", {
    method: "POST",
    headers: {
        "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
        grant_type: "authorization_code",
        code: "YOUR_AUTHORIZATION_CODE",
        redirect_uri: "https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/auth/callback/",
        code_verifier: "YOUR_PKCE_CODE_VERIFIER",
        client_id: "YOUR_CLIENT_ID",
        client_secret: "YOUR_CLIENT_SECRET"
    })
});

const data = await response.json();

console.log(data);

