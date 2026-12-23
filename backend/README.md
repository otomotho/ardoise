# PocketBase backend

Le binaire n'est pas commité (voir `.gitignore`).

```sh
# depuis backend/
curl -fsSL -o pb.zip https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v0.43.3/pocketbase_0.43.3_darwin_arm64.zip
unzip -o pb.zip && rm pb.zip
./pocketbase serve
```

- `pb_data/` : données locales, jamais commité.
- `pb_migrations/` : migrations versionnées, commitées.
