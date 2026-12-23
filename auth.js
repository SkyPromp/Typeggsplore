function base64url(bytes) {
	return btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=/g, "");
}

async function login() {
	const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
	const challenge = base64url(new Uint8Array(digest));
	const state = base64url(crypto.getRandomValues(new Uint8Array(32)));

	sessionStorage.setItem("typegg_verifier", verifier);
	sessionStorage.setItem("typegg_state", state);

	const params = new URLSearchParams({
		response_type: "code",
		client_id: "vxhdafuxz5ugltkw424lijffqc",
		// redirect_uri: "https://skypromp.github.io/Typeggsplore/auth/callback/",
		redirect_uri: "http://localhost:8000/auth/callback/",
		state: state,
		code_challenge: challenge,
		code_challenge_method: "S256",
		scope: "read"
	});

	window.location.href = `https://typegg.io/oauth/authorize?${params.toString()}`;
}

document.getElementById("login").addEventListener("click", login);

