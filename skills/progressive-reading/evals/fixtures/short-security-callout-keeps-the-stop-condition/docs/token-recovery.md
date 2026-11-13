# Token recovery

The recovery token is a bearer credential: anyone holding it can take over the account until it expires. Use only the local recovery destination http://127.0.0.1:8123/recover. If the link points anywhere else, stop and do not send the token; a lookalike page can capture it. A short expiry does not make disclosure harmless.
