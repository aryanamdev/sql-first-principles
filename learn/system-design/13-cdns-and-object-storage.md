---
title: CDNs and object storage
module: 1
minutes: 8
keyidea:
  - '**Object storage** (like Amazon S3) keeps files as objects addressed by a key. It is cheap, durable and nearly limitless, but not a file system or a database.'
  - A **CDN** keeps copies of files on servers in many cities, so users download from nearby instead of from your origin.
  - Put **big, rarely changing files** (images, video, scripts) in object storage behind a CDN, and keep app servers for logic.
reasoning:
  - kind: tool
    prompt: |
      A recipe app lets users upload photos. Today the photos are saved on the app server's own disk. The team wants to add a second app server. What should change?
    choices:
      - text: "Copy every photo to both servers' disks."
        why: Two copies drift apart, double the storage, and a third server makes it worse. Uploads to one server are missing on the other until copied.
      - text: "Store photos in object storage, save only the key in the database, and serve them through a CDN."
        correct: true
        why: |
          Object storage is shared by every server and keeps files safe on its own. The database row holds just `photos/123.jpg`. A CDN caches popular photos near users, so most downloads never reach your servers at all.
      - text: "Store the photos as binary blobs inside the main database."
        why: It works for a few files, but large blobs bloat the database, slow backups and waste its expensive memory and connections on file transfer.
    takeaway: |
      Files go to object storage, references go to the database, and a CDN serves the bytes close to users.
video:
  why:
    - show: "Carrying boxes through the front door"
      say: "Imagine every parcel for the whole building had to go through your living room. That's what you're doing when you send every photo through your app server. It's a nice living room. Don't use it as a warehouse."
    - show: "Most bytes are files"
      say: "Images, videos and app files are most of the bytes a product sends. Serving them from your own app servers wastes their power, ties files to one machine, and makes far-away users wait."
  how:
    - show: "Object storage"
      say: "Object storage, like Amazon S3, keeps files as objects found by a key. It's cheap, very durable, and almost limitless. The database stores only the key."
    - show: "Upload straight to storage"
      say: "For uploads, the backend hands the app a short-lived signed link, and the app uploads directly to storage. Your servers never touch the bytes."
    - show: "A CDN near every user"
      say: "Then a content delivery network keeps copies in many cities. A user in Pune downloads from a server nearby, and only a cache miss goes back to the origin."
    - show: "When the picture changes"
      say: "And if someone changes their photo? Don't overwrite the old one, because copies of it are sitting in cities all over the world. Give the new one a new name. Then there's nothing to clear up."
  recap:
    - show: "Files, keys, copies"
      say: "Files go to object storage, keys go to the database, and a CDN serves the bytes close to users."
    - show: "Private by default"
      say: "And keep buckets private. Open buckets have leaked millions of documents."
    - show: "Look at the address"
      say: "Right click on a picture on any big website, and look at where it comes from. It's almost never the website itself."
---
## Why

Images, videos, PDFs and app bundles are most of the bytes a product sends. Serving them from your own app servers wastes their CPU and memory on copying bytes, ties files to one machine's disk, and makes users far away wait. Two building blocks solve this together.

```guess
q: "Where should the profile photos of a million users be stored?"
options:
  - "In the database"
  - "On the app server"
  - "In object storage, with only the key in the database"
answer: 2
why: "Files are large and rarely change. Object storage is cheap and durable, and a CDN brings them close to the users."
```

## What

- **Object storage** (Amazon S3, Google Cloud Storage, Cloudflare R2) stores **objects**: a file plus a little metadata, found by a **key** like `recipes/481/cover.jpg`. It is designed for durability (many copies, in several data centres) and huge scale, at a low price per gigabyte. You can't edit part of an object in place; you replace the whole thing.
- A **CDN** (content delivery network) is a fleet of servers in many cities. When a user in Pune requests an image, the nearest CDN server answers from its cache. Only on a miss does it fetch from your **origin** (often the object store).

## How

The usual pattern for uploads:

1. The app asks the backend for permission to upload.
2. The backend returns a **pre-signed URL**: a short-lived link that lets the client upload one object directly to storage.
3. The client uploads straight to storage. Your servers never touch the bytes.
4. The backend saves the object's key in the database.
5. Pages show the image through the CDN: `https://cdn.example.com/recipes/481/cover.jpg`.

Cache control decides freshness. Files whose names include a version or hash (`app.3f9a.js`) can be cached for a year, because a new version gets a new name. Files that keep their name need a shorter lifetime, or an explicit **purge** when they change.

## Gotcha

Objects are often public by accident. A bucket left open has leaked millions of private documents in real incidents. Keep buckets private by default, and give access through signed URLs or the CDN.
