// Practice content for System Design topics, keyed by SD.topics id (sysdesign_data.js). Topics without an entry still get the
// lesson page (summary, use, trade-offs, pitfalls) with a manual "mark complete"; an entry adds the teaching extras and the
// practice steps that make completion earned.
//   goal   one sentence, shown under the title
//   mins   rough time to read and practice
//   blocks extra teaching after the topic's own sections: {md}, {tip}, {warn}, {seq} (timeline, sysdesign_sequence.js),
//          {graph} (architecture diagram, sysdesign_diagram.js)
//   parts  {id,type:"quiz",q,options[],answer,why}  or  {id,type:"explain",title,prompt,rubric}  (explain is AI-reviewed)
// Part ids are persisted in sysdesign-progress-v1, so keep them stable.
const SD_LESSONS={
requirements:{
  goal:"Turn a vague prompt into a short list of functional and measurable non-functional requirements, and say which ones will drive the design.",
  mins:20,
  blocks:[
    {md:"### Two kinds of requirement\n| | Functional | Non-functional |\n|---|---|---|\n| Answers | What does the system do? | How well does it do it? |\n| Looks like | \"Users can post a photo\", \"Users can follow others\" | \"Feed loads in under 200 ms at p99\", \"99.99% available\" |\n| Written as | Actions a user or another system takes | A quality plus a number |\n| Drives | The API and data model | The architecture: caching, sharding, replication, consistency |"},
    {md:"### Functional requirements\nAsk who the users are and what the core actions are, then **pick the 3 or 4 that matter** and explicitly cut the rest.\n- Phrase each as \"a user can ...\".\n- Include read paths and write paths. Most prompts hide one of them.\n- Say what is **out of scope** (\"no video, no ads, no admin tools\") and let the interviewer push back."},
    {md:"### Non-functional requirements\nThese are the qualities. A checklist to ask about:\n- **Scale**: daily active users, requests per second, data size, growth.\n- **Read vs write ratio**: is it 100:1 reads (cache it) or write-heavy (partition and batch)?\n- **Latency**: which operations must feel instant, and at what percentile?\n- **Availability**: is downtime acceptable? 99.9% is about 9 hours a year, 99.99% about 1 hour.\n- **Consistency**: can a user see stale data for a few seconds, or must every read see the latest write?\n- **Durability**: can we ever lose data? (A payment: never. A \"like\" count: maybe.)\n- **Other**: security and privacy, cost, geography, compliance."},
    {tip:"A non-functional requirement without a number cannot be used. \"Fast\" decides nothing; \"under 200 ms at p99\" tells you whether you need a cache. If the interviewer will not give a number, propose one and ask them to confirm it."},
    {md:"### Requirements pick the design\nThe same feature becomes a very different system depending on the qualities you commit to.\n- **Chat** that must never lose a message and keep order per conversation: durable storage, per-conversation ordering, acknowledgements.\n- **Feed** where a few seconds of staleness is fine: cache heavily, accept eventual consistency, favour availability.\n- **Ticket booking** where two people must never get the same seat: strong consistency on that write path, even if it is slower."},
    {warn:"Do not spend 20 minutes here. About 5 minutes of questions, then a clear summary of what you will and will not build. The point is to anchor the rest of the interview, not to stall it."}
  ],
  parts:[
    {id:"q-classify",type:"quiz",q:"Which of these is a non-functional requirement?",options:["Users can upload a profile picture","Users can search for other users by name","Search results return in under 300 ms at p99","Users can reset their password by email"],answer:2,why:"The first, second and fourth describe things a user can do, so they are functional. A latency target is a quality of how the system behaves, which makes it non-functional."},
    {id:"q-measurable",type:"quiz",q:"Which non-functional requirement is the most useful in a design discussion?",options:["The system should be fast","The system should be highly scalable","The feed should load in under 200 ms at p99 for 10M daily users","The system should be reliable"],answer:2,why:"It names a quality, a percentile and a scale, so you can check a design against it. The others are vague wishes that every design claims to satisfy."},
    {id:"q-drives",type:"quiz",q:"A requirement says \"two users must never book the same seat\". What does it most directly push you toward?",options:["A CDN for static assets","Strong consistency (for example a transaction or lock) on the booking write","Eventual consistency with background reconciliation","Sharding by user id for speed"],answer:1,why:"Double-booking is a correctness failure, so the booking write needs strong consistency even at some cost in latency or availability. Eventual consistency would allow the conflict and fix it later, which this requirement forbids."},
    {id:"q-scope",type:"quiz",q:"The interviewer says \"design Twitter\". What is the best first move?",options:["Draw the load balancer and database","Ask who the users are, pick the core features, and confirm what is out of scope","Start estimating storage for ten years","List every feature Twitter has"],answer:1,why:"The prompt is deliberately vague. Clarify and narrow it first, because everything later (estimates, API, architecture) depends on what you agreed to build."},
    {id:"x-url",type:"explain",title:"Requirements for a URL shortener",prompt:"You are asked to design a URL shortener (like bit.ly). Write the **functional** and **non-functional** requirements you would propose. Give 3 or 4 functional requirements, say what is out of scope, and give at least four non-functional requirements with numbers or clear targets. Then say which one or two will shape the design most, and why.",rubric:"Good answers have a short functional list phrased as user actions (create a short link from a long URL, redirect a short link to the original, maybe optional custom alias or expiry) and an explicit out-of-scope list (for example analytics, accounts, link editing). Non-functional items name a quality with a number or concrete target: high availability for redirects, low redirect latency (tens of ms), scale stated as links created and redirects per day with a read-heavy ratio, durability (a created link must not be lost), links hard to guess or unique. They note that eventual consistency is acceptable for some parts and uniqueness of short codes is not. They pick the drivers (read-heavy redirect path and availability/latency, which point to caching and replication; unique code generation) and tie each to a design consequence. Penalize vague adjectives with no numbers, a feature dump with no prioritisation, and no link between requirements and design."},
    {id:"x-chat",type:"explain",title:"Requirements for a chat app",prompt:"Now do the same for a chat application like WhatsApp or Slack. Write your functional requirements (and what you cut), then your non-functional requirements with targets. Call out one place where two non-functional goals pull against each other and say which you would favour.",rubric:"Good answers list core functional requirements as user actions (send and receive one-to-one messages in real time, group chats, message history, online presence or delivery/read receipts as optional) and cut things like voice/video calls, stories and payments. Non-functional items are measurable: low delivery latency (for example under a few hundred ms), scale in users and messages per second, high availability, durability (acknowledged messages are not lost), ordering of messages within a conversation, and possibly offline delivery. They identify a real tension, such as consistency or ordering versus availability and latency across regions, or durability versus latency of acknowledgement, and make a justified choice (for example per-conversation ordering and durable storage matter more than global ordering). Penalize generic quality words with no targets, forgetting offline users or ordering, and naming a trade-off without choosing a side."}
  ]
},
scaling:{
  goal:"Explain how a design grows from one server to many, and name the bottleneck before adding a component.",
  mins:12,
  blocks:[
    {md:"### The usual growth order\n1. One server: app and database together. Fine until you can name a limit.\n2. Split the database from the app server.\n3. Make app servers **stateless** and put a load balancer in front.\n4. Add a cache and read replicas for reads.\n5. Partition (shard) the data when writes or storage outgrow one node."},
    {tip:"Interviewers reward a design that grows when the numbers say so. Say \"at 50 QPS one box is fine; at 5,000 reads per second I would add a cache\" instead of drawing everything up front."}
  ],
  parts:[
    {id:"q-stateless",type:"quiz",q:"Why do designs keep app servers stateless?",options:["Stateless servers use less memory","Any server can handle any request, so you can add or remove servers freely","It removes the need for a database","It makes requests faster by skipping authentication"],answer:1,why:"If session state lives on one server, requests must stick to it. Pushing state into a database, cache or object store lets the load balancer send a request anywhere."},
    {id:"q-bottleneck",type:"quiz",q:"A service handles 20 writes/s and 2,000 reads/s, and the database CPU is pegged by reads. What is the cheapest first fix?",options:["Shard the database by user id","Add read replicas and a cache in front of the reads","Move to a bigger write-optimized database","Add more app servers"],answer:1,why:"The load is read-heavy, so scale reads: cache hot data and add replicas. Sharding fixes write or storage limits, which this system does not have. More app servers would only send more reads to the same database."},
    {id:"q-vertical",type:"quiz",q:"What is the main drawback of only scaling vertically (a bigger machine)?",options:["It needs a load balancer","It is capped by the largest machine and stays a single point of failure","It cannot run a database","It always costs less than horizontal scaling"],answer:1,why:"Vertical scaling is simple and often right at first, but there is a ceiling and one failure takes everything down. That is why the design eventually moves to horizontal scaling."},
    {id:"x-scale",type:"explain",title:"Scale a design out loud",prompt:"A photo-sharing app starts on one server and grows to 10M daily users. Walk through how you would evolve the design. Name what breaks at each step and the component you add to fix it.",rubric:"Good answers name a concrete bottleneck at each step (not just 'it gets slow'), cover stateless app servers behind a load balancer, caching and read replicas for reads, object storage plus CDN for photos, and sharding or partitioning only when writes or data size demand it. They tie each addition to a number or symptom. Penalize adding components with no justification."}
  ]
},
cache:{
  goal:"Pick a caching strategy, defend its freshness trade-off, and handle the failure modes (stampede, stale data).",
  mins:15,
  blocks:[
    {md:"### The four strategies in one table\n| Strategy | Read path | Write path | Good for |\n|---|---|---|---|\n| Cache-aside | app checks cache, on miss reads DB and fills | write DB, invalidate or update cache | the default for read-heavy data |\n| Read-through | cache fetches from DB on a miss | write DB | same as cache-aside, simpler app code |\n| Write-through | read from cache | write cache and DB together | data you cannot lose, read soon after write |\n| Write-back | read from cache | write cache, flush to DB later | very high write rates, can tolerate loss |"},
    {warn:"A cache is never the source of truth. If losing the cache would lose data, you have built a database, so design it like one."}
  ],
  parts:[
    {id:"q-aside",type:"quiz",q:"In cache-aside, what happens on a cache miss?",options:["The cache fetches from the database by itself","The app reads the database, then puts the value in the cache","The request fails and is retried","The app writes to the cache first and the database later"],answer:1,why:"With cache-aside the application owns the logic: check cache, on a miss load from the DB and fill the cache. A cache that loads by itself is read-through."},
    {id:"q-stampede",type:"quiz",q:"A hot key's TTL expires and thousands of requests hit the database at once. What is this called and what helps?",options:["Cache poisoning; use a longer key","Cache stampede; use request coalescing, a lock, or jittered TTLs","Write amplification; use write-back","Hot partition; add shards"],answer:1,why:"This is a cache stampede (thundering herd). Let one request rebuild the value while others wait or serve the stale value, and add random jitter to TTLs so keys do not all expire together."},
    {id:"q-writeback",type:"quiz",q:"Which choice carries the risk of losing acknowledged writes if the cache node dies?",options:["Cache-aside","Write-through","Write-back","Read-through"],answer:2,why:"Write-back acknowledges after writing the cache and flushes to the database later, so a crash before the flush loses data. The others write the database on the write path or leave it as the source of truth."},
    {id:"x-cache",type:"explain",title:"Cache a profile page",prompt:"Your profile service gets 50k reads/s and 200 writes/s, and the database is struggling. Describe how you would add caching: what you cache, which strategy, TTL and invalidation, and what could go wrong.",rubric:"Good answers choose cache-aside (or read-through) for read-heavy data, state what is cached and the key, justify a TTL against how stale a profile may be, describe invalidating or updating the entry on write, and name at least one failure mode with a mitigation (stampede on a hot profile, stale data, cache outage falling back to the DB without overload). Bonus for estimating hit rate or memory needs."}
  ]
},
cap:{
  goal:"Use CAP and consistency levels per operation instead of as a label for a whole system.",
  mins:12,
  blocks:[
    {md:"### What the theorem actually says\nA network partition **will** happen eventually. While it lasts, a system must either refuse some requests (stay consistent, lose availability) or answer with possibly stale data (stay available, lose consistency). Without a partition you can have both, but strong consistency still costs latency (the PACELC refinement)."},
    {tip:"In an interview, make the choice per operation: \"payments and inventory counts are strongly consistent; the like counter and the feed are eventually consistent.\""}
  ],
  parts:[
    {id:"q-partition",type:"quiz",q:"During a network partition, a system that keeps answering every request with possibly stale data has chosen:",options:["Consistency over availability","Availability over consistency","Neither; partitions cannot be tolerated","Both, because it replicates synchronously"],answer:1,why:"Answering every request from whichever side you can reach, even if it lags, is choosing availability (AP). Refusing requests that cannot be confirmed is choosing consistency (CP)."},
    {id:"q-which",type:"quiz",q:"Which feature most clearly needs strong consistency?",options:["Like counts on a post","The order of items in a news feed","Not selling the last concert ticket to two buyers","Showing a user's follower count"],answer:2,why:"Uniqueness and inventory constraints cannot tolerate two nodes disagreeing. Counts and feed order can be a little stale without harm."},
    {id:"q-ryw",type:"quiz",q:"A user edits their profile and the page reloads showing the old data from a lagging replica. Which cheap guarantee fixes this?",options:["Linearizability across the whole database","Read-your-writes (route the user's reads to the leader or a fresh replica for a while)","Removing replication","Longer cache TTLs"],answer:1,why:"Read-your-writes only promises that a user sees their own updates. It is much cheaper than making everything strongly consistent."},
    {id:"x-cap",type:"explain",title:"Choose consistency per feature",prompt:"For a ticket-booking site, pick the consistency level for: (a) seat reservation, (b) the 'tickets left' badge on the event page, (c) a user's booking history. Explain each choice and what the user sees during a partition.",rubric:"Good answers make reservation strongly consistent (single writer, or a transaction/lock per seat) and accept refusing or delaying requests during a partition; allow the badge to be eventually consistent and approximate; give booking history read-your-writes at least. They frame it as a per-operation trade-off, mention user-visible behaviour in a partition, and avoid claiming 'CAP says pick two' as a permanent label."}
  ]
},
sharding:{
  goal:"Choose a shard key and scheme from the access pattern, and name the costs of splitting data.",
  mins:15,
  blocks:[
    {md:"### Three ways to split\n- **Range**: keys A-F on shard 1, G-M on shard 2. Great for range scans, easy to create hot spots (all new rows on the last shard).\n- **Hash**: `hash(key) % N` spreads load evenly, but range queries scatter and changing N moves most keys. Consistent hashing reduces that movement.\n- **Directory**: a lookup service maps key to shard. Flexible, but the directory is another system to run."},
    {tip:"Ask what the dominant query is before choosing. The shard key should appear in it, so one request touches one shard."}
  ],
  parts:[
    {id:"q-hot",type:"quiz",q:"You shard a posts table by creation timestamp ranges. What goes wrong?",options:["Reads become impossible","Every new write lands on the newest shard, creating a hot spot","Shards become too small","Joins get faster"],answer:1,why:"A monotonically increasing key sends all current writes to one shard. Hashing a well-distributed key (or a compound key) spreads them."},
    {id:"q-key",type:"quiz",q:"A messaging app mostly loads one conversation at a time. Which shard key fits best?",options:["Message timestamp","Sender id","Conversation id","Random uuid per message"],answer:2,why:"Sharding by conversation id keeps all messages of a conversation together, so the common read hits one shard. A random id would scatter a conversation across every shard."},
    {id:"q-reshard",type:"quiz",q:"With hash(key) % N, what happens when you go from N=4 to N=5 shards?",options:["Nothing moves","Roughly a fifth of keys move","Most keys map to a different shard","Only the new shard's keys move"],answer:2,why:"Changing the modulus remaps most keys, so you would copy most of your data. Consistent hashing (or many virtual shards) limits movement to about 1/N of the keys."},
    {id:"x-shard",type:"explain",title:"Shard a database",prompt:"An orders database for a marketplace has outgrown one node. Choose a shard key and scheme, and explain what gets harder (queries, transactions, resharding) and how you would cope.",rubric:"Good answers pick a key from the dominant access pattern (for example customer or seller id, with a stated reason), choose hash vs range with its trade-off, and name concrete costs: cross-shard queries and joins (scatter-gather or denormalization), cross-shard transactions (avoid, or use sagas), hot keys, and resharding (consistent hashing or many logical shards). Penalize choosing a key without tying it to queries."}
  ]
},
queues:{
  goal:"Use a queue to decouple and smooth load, and design consumers that survive duplicates and failures.",
  mins:12,
  blocks:[
    {md:"### What a work queue gives you\n- **Decoupling**: the producer does not wait for the slow work.\n- **Buffering**: a spike fills the queue instead of overwhelming the consumer.\n- **Retries**: a message is acknowledged only after success, otherwise redelivered.\n\nThe price is that delivery is realistically **at-least-once**, so the same message can arrive twice."},
    {warn:"\"Exactly-once delivery\" is a claim to question. The practical answer is at-least-once delivery plus idempotent consumers."}
  ],
  parts:[
    {id:"q-atleast",type:"quiz",q:"A consumer processes a message and crashes before acknowledging it. What does the queue do?",options:["Drops the message","Redelivers it, so the consumer may see it twice","Moves it to the front and blocks the queue forever","Delivers it to every consumer"],answer:1,why:"Unacknowledged messages are redelivered. That is why consumers must tolerate duplicates (idempotency)."},
    {id:"q-idem",type:"quiz",q:"Which makes a 'send welcome email' consumer safe under redelivery?",options:["Increase the queue size","Record a message/idempotency key and skip if already processed","Acknowledge before sending","Run only one consumer"],answer:1,why:"Storing a processed-key (or making the operation naturally idempotent) lets a duplicate be ignored. Acknowledging first would instead risk losing the email on a crash."},
    {id:"q-growth",type:"quiz",q:"The queue depth grows steadily all day. What does this most likely mean?",options:["Producers are too slow","Consumers cannot keep up with the arrival rate","The queue is working as intended","Messages are being delivered twice"],answer:1,why:"Steady growth means arrivals exceed processing capacity. Add consumers, speed up the work, or shed load. Alert on depth and age so it is not hidden."},
    {id:"x-queue",type:"explain",title:"Add a queue to a request path",prompt:"Image uploads trigger thumbnail generation that takes seconds. Describe how a queue changes the design: what the API returns, how workers are scaled, and how you handle failures, duplicates and poison messages.",rubric:"Good answers return quickly after storing the upload and enqueueing a job, scale workers by queue depth, use acknowledgements and retries with backoff, make the worker idempotent (same input gives same output, or a dedupe key), and use a dead-letter queue for messages that keep failing. They mention how the client learns the result (polling, webhook, push) and monitoring queue depth/age."}
  ]
},
replication:{
  goal:"Explain leader-follower replication, its lag and failover risks, and how to read your own writes.",
  mins:12,
  blocks:[
    {md:"### Sync vs async\n- **Synchronous**: the leader waits for a follower before acknowledging. Durable, but slower, and one slow follower stalls writes.\n- **Asynchronous**: the leader acknowledges immediately. Fast, but followers lag and a failover can lose the most recent writes.\n\nMany systems use one synchronous follower plus asynchronous others."}
  ],
  parts:[
    {id:"q-lag",type:"quiz",q:"A user posts a comment, refreshes, and the comment is missing. The most likely cause is:",options:["The cache was full","The read hit a follower that had not yet received the write","The leader rejected the write","The load balancer dropped the request"],answer:1,why:"With asynchronous replication a follower can lag. Fix it with read-your-writes: send that user's reads to the leader (or a caught-up replica) for a short window."},
    {id:"q-failover",type:"quiz",q:"The leader dies with async replication. What risk comes with promoting a follower?",options:["The new leader is read-only","Recently acknowledged writes that had not replicated are lost","All followers become leaders","Replication cannot resume"],answer:1,why:"Writes acknowledged by the old leader but not yet copied are gone once a lagging follower takes over. Synchronous replication to at least one follower reduces this."},
    {id:"q-split",type:"quiz",q:"What is split brain and how is it prevented?",options:["Two caches disagree; use a longer TTL","Two nodes both believe they are leader; use leader election with fencing/quorum","A table is split across shards; use hashing","Followers fall behind; use sync replication"],answer:1,why:"If a partitioned old leader keeps accepting writes while a new one is elected, data diverges. A quorum-based election plus fencing tokens stops the old leader from writing."},
    {id:"x-repl",type:"explain",title:"Design for read scale and failover",prompt:"A read-heavy service uses one leader and three followers. Explain how reads and writes are routed, what staleness users may see and how you limit it, and what happens when the leader fails.",rubric:"Good answers send writes to the leader and spread reads over followers, acknowledge replication lag and propose read-your-writes or monotonic reads for sessions, choose sync vs async with a stated durability/latency trade-off, and describe failover (detect failure, elect a follower, fence the old leader, repoint clients) including possible loss of unreplicated writes."}
  ]
},
contention:{
 "goal": "Keep many simultaneous writes to the same row correct, in order and fast enough, and explain what each fix costs.",
 "mins": 30,
 "blocks": [
  {
   "md": "### The problem: two buyers, one item\nThe obvious code reads the stock, checks it, then writes the new value:\n\n```\nstock = SELECT stock FROM products WHERE id = 42\nif stock > 0:\n    UPDATE products SET stock = {stock - 1} WHERE id = 42\n    create_order()\n```"
  },
  {
   "seq": {
    "title": "Oversell: both buyers see the same 1",
    "actors": [
     "Alice",
     "Database",
     "Bob"
    ],
    "steps": [
     [
      0,
      1,
      "read stock"
     ],
     [
      1,
      0,
      "1"
     ],
     [
      2,
      1,
      "read stock"
     ],
     [
      1,
      2,
      "1"
     ],
     [
      0,
      1,
      "set stock = 0, create order"
     ],
     [
      2,
      1,
      "set stock = 0, create order",
      "bad"
     ],
     [
      1,
      null,
      "1 item, 2 orders",
      "bad"
     ]
    ]
   }
  },
  {
   "md": "This is a **lost update**: Bob decided using a value that was no longer true when he wrote. Wrapping it in a transaction does not fix it at the default isolation level (READ COMMITTED). Every solution below makes sure **the decision and the write cannot be separated**.\n\n### Solution 1: one conditional write (start here)\nPut the check inside the write. The database locks the row for that one statement, and the second writer re-checks the condition after the first commits.\n\n```\nUPDATE products SET stock = stock - 1\nWHERE id = 42 AND stock >= 1;      -- 1 row changed: you got it. 0 rows: sold out.\n```"
  },
  {
   "seq": {
    "title": "Conditional write: the second buyer is told no",
    "actors": [
     "Alice",
     "Database",
     "Bob"
    ],
    "steps": [
     [
      0,
      1,
      "decrement if stock >= 1"
     ],
     [
      2,
      1,
      "decrement if stock >= 1"
     ],
     [
      1,
      0,
      "1 row changed",
      "ok"
     ],
     [
      1,
      2,
      "0 rows: sold out",
      "ok"
     ]
    ]
   }
  },
  {
   "md": "- **Good:** simplest, fastest, no retries, no lock held between round trips.\n- **Costs:** only works when the rule fits in one statement. Writers to that row still take turns.\n\n### Solution 2: pessimistic lock\nLock the row, then read, think and write. Others wait their turn.\n\n```\nBEGIN;\nSELECT stock, per_user_limit FROM products WHERE id = 42 FOR UPDATE;\n-- check several rules in code\nUPDATE products SET stock = stock - 1 WHERE id = 42;\nINSERT INTO orders (...);\nCOMMIT;\n```"
  },
  {
   "seq": {
    "title": "Row lock: Bob waits for Alice",
    "actors": [
     "Alice",
     "Database",
     "Bob"
    ],
    "steps": [
     [
      0,
      1,
      "SELECT ... FOR UPDATE"
     ],
     [
      1,
      0,
      "locked, stock = 1",
      "ok"
     ],
     [
      2,
      1,
      "SELECT ... FOR UPDATE"
     ],
     [
      2,
      null,
      "blocked, waiting"
     ],
     [
      0,
      1,
      "stock = 0, COMMIT"
     ],
     [
      1,
      2,
      "unlocked, stock = 0"
     ],
     [
      2,
      null,
      "sold out",
      "ok"
     ]
    ]
   }
  },
  {
   "md": "- **Good:** easy to reason about; handles rules that span several rows; no wasted work.\n- **Costs:** throughput is 1 / (time the lock is held). At 5 ms that is about **200 purchases per second** for this item, however many servers you add. Waiting requests tie up database connections. Locking several rows in different orders can deadlock, so always lock in a fixed order.\n\n### Solution 3: optimistic lock (version check)\nTake no lock. Remember the version you read, and only write if it has not changed.\n\n```\nSELECT stock, version FROM products WHERE id = 42;          -- stock 5, version 7\nUPDATE products SET stock = 4, version = 8\nWHERE id = 42 AND version = 7;                              -- 0 rows: re-read and retry\n```"
  },
  {
   "seq": {
    "title": "Version check: the stale write is rejected",
    "actors": [
     "Alice",
     "Database",
     "Bob"
    ],
    "steps": [
     [
      0,
      1,
      "read: stock 5, v7"
     ],
     [
      2,
      1,
      "read: stock 5, v7"
     ],
     [
      0,
      1,
      "write stock 4 if v7"
     ],
     [
      1,
      0,
      "ok, now v8",
      "ok"
     ],
     [
      2,
      1,
      "write stock 4 if v7"
     ],
     [
      1,
      2,
      "0 rows: version is 8",
      "bad"
     ],
     [
      2,
      1,
      "re-read, retry with v8",
      "ok"
     ]
    ]
   }
  },
  {
   "md": "- **Good:** nothing is held while a user or service is thinking, so it suits edits that span an HTTP round trip (return `409` on conflict).\n- **Costs:** on a hot row it falls apart. If 100 buyers read v7, one wins and 99 retry, then 98, and so on. Retries need a limit and random backoff.\n\n### Solution 4: let the database enforce it\n- **Unique constraint:** one row per thing that can be taken, such as `UNIQUE (event_id, seat_no)` on bookings. The second insert fails. Ideal for seats, usernames, time slots.\n- **SERIALIZABLE isolation:** the database detects transactions that could not have happened one after another and aborts one. It catches rules across many rows (two bookings that each pass an overlap check), but you must retry aborts, and they climb under contention.\n\n### Solution 5: reserve, then pay\nPayment takes seconds, far too long to hold a lock. Take the item with a short write that **expires**, charge outside any transaction, then confirm."
  },
  {
   "seq": {
    "title": "Hold with expiry: no lock while the card is charged",
    "actors": [
     "Buyer",
     "Order service",
     "Database",
     "Payments"
    ],
    "steps": [
     [
      0,
      1,
      "Buy"
     ],
     [
      1,
      2,
      "hold 1, expires in 10 min"
     ],
     [
      2,
      1,
      "held",
      "ok"
     ],
     [
      1,
      3,
      "charge (idempotency key)"
     ],
     [
      3,
      1,
      "paid"
     ],
     [
      1,
      2,
      "HELD to SOLD if not expired"
     ],
     [
      1,
      0,
      "confirmed",
      "ok"
     ]
    ]
   }
  },
  {
   "md": "- If payment fails or the buyer leaves, a sweeper returns expired holds to stock.\n- If payment succeeds **after** the hold expired, you must refund or re-reserve. Say this out loud.\n- **Costs:** more states to handle, and stock can look sold out while held items are never bought.\n\n### Solution 6: queue the writes (single writer per item)\nStop making writers compete. Put purchase requests on a queue **partitioned by product id**, so one worker handles one product, in arrival order."
  },
  {
   "graph": {
    "nodes": [
     {
      "id": "u",
      "label": "Buyers",
      "tech": "",
      "kind": "client"
     },
     {
      "id": "api",
      "label": "Order API",
      "tech": "returns 202",
      "kind": "service"
     },
     {
      "id": "q",
      "label": "Queue",
      "tech": "partition = product id",
      "kind": "queue"
     },
     {
      "id": "w",
      "label": "Worker",
      "tech": "one per partition",
      "kind": "worker"
     },
     {
      "id": "db",
      "label": "Inventory DB",
      "tech": "",
      "kind": "database"
     }
    ],
    "edges": [
     {
      "from": "u",
      "to": "api",
      "label": "buy",
      "flow": "write"
     },
     {
      "from": "api",
      "to": "q",
      "label": "enqueue",
      "flow": "write"
     },
     {
      "from": "q",
      "to": "w",
      "label": "in order",
      "flow": "async"
     },
     {
      "from": "w",
      "to": "db",
      "label": "batch update",
      "flow": "write"
     },
     {
      "from": "w",
      "to": "u",
      "label": "result",
      "flow": "async"
     }
    ]
   }
  },
  {
   "md": "- **Good:** no lock contention, first come first served, absorbs spikes, and the worker can apply 100 purchases in one write.\n- **Costs:** the answer is asynchronous (the UI shows \"processing\"). One product is capped at one worker's speed. A backlog means people wait for an item that is already gone, so reject early once sold out.\n\n### Solution 7: split the hot row\nTurn one counter of 1,000 into 10 buckets of 100. A buyer decrements a random bucket, and tries another if it is empty."
  },
  {
   "graph": {
    "nodes": [
     {
      "id": "api",
      "label": "Order service",
      "tech": "picks a bucket",
      "kind": "service"
     },
     {
      "id": "a",
      "label": "Bucket 1",
      "tech": "stock 100",
      "kind": "database"
     },
     {
      "id": "b",
      "label": "Bucket 2",
      "tech": "stock 100",
      "kind": "database"
     },
     {
      "id": "c",
      "label": "Bucket 10",
      "tech": "stock 100",
      "kind": "database"
     }
    ],
    "edges": [
     {
      "from": "api",
      "to": "a",
      "label": "",
      "flow": "write"
     },
     {
      "from": "api",
      "to": "b",
      "label": "",
      "flow": "write"
     },
     {
      "from": "api",
      "to": "c",
      "label": "",
      "flow": "write"
     }
    ]
   }
  },
  {
   "md": "- **Good:** about 10 times the write throughput, still strongly consistent per bucket.\n- **Costs:** reading the total means summing buckets; the last few items are scattered; buying 3 at once may span buckets.\n\n### Solution 8: gate in memory (flash sales)\nDecrement a Redis counter first. Only the winners ever reach the database."
  },
  {
   "graph": {
    "nodes": [
     {
      "id": "u",
      "label": "100k buyers",
      "tech": "",
      "kind": "client"
     },
     {
      "id": "api",
      "label": "Order API",
      "tech": "",
      "kind": "service"
     },
     {
      "id": "r",
      "label": "Redis",
      "tech": "atomic DECR of stock",
      "kind": "cache"
     },
     {
      "id": "q",
      "label": "Queue",
      "tech": "winners only",
      "kind": "queue"
     },
     {
      "id": "db",
      "label": "Orders DB",
      "tech": "source of truth",
      "kind": "database"
     }
    ],
    "edges": [
     {
      "from": "u",
      "to": "api",
      "label": "buy",
      "flow": "write"
     },
     {
      "from": "api",
      "to": "r",
      "label": "take 1",
      "flow": "write"
     },
     {
      "from": "api",
      "to": "q",
      "label": "if >= 0",
      "flow": "async"
     },
     {
      "from": "q",
      "to": "db",
      "label": "create order",
      "flow": "async"
     }
    ]
   }
  },
  {
   "md": "- **Good:** handles far more than a database row can, and rejects the losers almost for free.\n- **Costs:** two sources of truth. If Redis fails over or an order is never written, the counts drift, so keep the database check as the final guard and reconcile.\n\n### Compare them\n| Approach | Hot-row throughput | Buyer gets answer | Main risk | Use when |\n|---|---|---|---|---|\n| Conditional write | High | Immediately | Rule must fit one statement | Default for stock and balances |\n| Pessimistic lock | Low | After waiting | Queues, deadlocks | Several rules or rows together |\n| Optimistic version | Low when hot | Immediately or retry | Retry storms | Conflicts are rare |\n| Unique constraint | High | Immediately | Only expresses uniqueness | Seats, usernames, slots |\n| Reservation with TTL | Medium | Immediately | Expiry vs late payment | Payment or user steps in between |\n| Queue per item | High with batching | Later | Backlog, async UI | Spikes, fairness, strict order |\n| Split counter | Very high | Immediately | Awkward totals | One counter is the bottleneck |\n| Redis gate | Highest | Immediately (provisional) | Drift from database | Flash sales |\n\n### How to choose\n1. Can the rule be **one conditional write or a constraint**? Do that.\n2. Needs several rows or complex checks, with modest traffic? **Lock them**, in a fixed order.\n3. Conflicts rare, or a user is editing in between? **Version check**.\n4. A slow external step in the middle? **Reservation with expiry**.\n5. One row still too hot? **Queue**, **split** it, or **gate** it.\n\nThese combine. A ticket sale often uses a waiting room, then a Redis gate, then a reservation backed by a unique constraint.\n\n### Ordering: when writes arrive in the wrong order\nLocks stop writes from overlapping. They do **not** make them arrive in the right order. Retries, multiple consumers and network delays can deliver an older change last."
  },
  {
   "seq": {
    "title": "An older update overwrites a newer one",
    "actors": [
     "Order service",
     "Network",
     "Shipping DB"
    ],
    "steps": [
     [
      0,
      1,
      "v1: address = Oak St"
     ],
     [
      0,
      1,
      "v2: address = Elm St"
     ],
     [
      1,
      2,
      "v2 arrives first",
      "ok"
     ],
     [
      1,
      2,
      "v1 arrives late (retried)",
      "bad"
     ],
     [
      2,
      null,
      "parcel goes to Oak St",
      "bad"
     ]
    ]
   }
  },
  {
   "md": "| Fix | How | Trade-off |\n|---|---|---|\n| Version guard | `UPDATE ... SET ..., version = 2 WHERE id = ? AND version < 2` | Easy; the stale write is dropped, so each message must carry the full state |\n| Sequence per key | Apply only `last + 1`; hold or retry anything further ahead | Works for deltas like +1 / -1; a missing message stalls that key |\n| Partition by key | All events for one order go to the same partition, one consumer | Order guaranteed per key only, never globally; a hot key limits throughput |\n| State machine | Reject impossible moves, such as SHIPPED back to PAID | A good safety net, not enough alone |"
  },
  {
   "tip": "Do not order by wall-clock timestamps from different servers. Their clocks disagree, so \"last write wins\" can keep the older write. Use a version or sequence number issued by whoever owns the data."
  },
  {
   "md": "### Purchasing: the same order twice\nThe buyer double-clicks, or the request times out and the app retries. Nothing is concurrent in a way a stock lock would catch: it is two valid purchases unless you can tell they are the same one."
  },
  {
   "seq": {
    "title": "Idempotency key: the retry does not buy again",
    "actors": [
     "Buyer",
     "Order service",
     "Database"
    ],
    "steps": [
     [
      0,
      1,
      "buy, key = abc"
     ],
     [
      1,
      2,
      "save order + key abc"
     ],
     [
      1,
      0,
      "response lost",
      "bad"
     ],
     [
      0,
      1,
      "retry, key = abc"
     ],
     [
      1,
      2,
      "key abc already used"
     ],
     [
      1,
      0,
      "return the original order",
      "ok"
     ]
    ]
   }
  },
  {
   "md": "Create the key once on the client per purchase attempt, and store it under a **unique constraint in the same transaction** as the order. Pass a key to the payment provider too, so a retried charge is not a second charge."
  },
  {
   "warn": "A strong answer names all three problems separately: concurrency (two people, one item), ordering (changes applied out of sequence) and duplicates (one person, two requests). Each needs its own fix."
  }
 ],
 "parts": [
  {
   "id": "q-lost",
   "type": "quiz",
   "q": "Two requests each read stock = 1 inside their own READ COMMITTED transaction, then each writes stock = 0 and creates an order. What fixes it with the least machinery?",
   "options": [
    "Add more app servers",
    "UPDATE ... SET stock = stock - 1 WHERE id = ? AND stock >= 1, and check the row count",
    "Cache the stock value in memory on each server",
    "Retry the transaction if it is slow"
   ],
   "answer": 1,
   "why": "The condition and the write happen as one statement, so the second request re-checks after the first commits and changes no rows. A plain transaction alone did not stop the lost update."
  },
  {
   "id": "q-hot",
   "type": "quiz",
   "q": "A flash sale sends 20,000 purchase attempts per second at one product row. Which approach copes worst?",
   "options": [
    "A Redis counter in front of the database",
    "A queue partitioned by product id",
    "Optimistic locking with retries",
    "Splitting the stock into buckets"
   ],
   "answer": 2,
   "why": "Almost every optimistic attempt reads a version that is already stale, so most work is thrown away and retries add even more load. The others reduce or remove the competition for one row."
  },
  {
   "id": "q-lock",
   "type": "quiz",
   "q": "A row lock is held for 10 ms per purchase. About how many purchases per second can one product take?",
   "options": [
    "10",
    "100",
    "1,000",
    "As many as you have app servers"
   ],
   "answer": 1,
   "why": "Writers go one at a time, so 1 second / 10 ms = 100. Adding servers only lengthens the line."
  },
  {
   "id": "q-order",
   "type": "quiz",
   "q": "Address updates for an order can be retried and arrive out of order. What stops an old address from winning?",
   "options": [
    "A pessimistic lock on the row",
    "Each update carries a version, and is applied only if it is newer than the stored one",
    "Sorting by the receiving server's clock",
    "A bigger queue"
   ],
   "answer": 1,
   "why": "A lock only stops overlap; the late, older write would still apply afterwards. A version from the source says which change is newer."
  },
  {
   "id": "q-dup",
   "type": "quiz",
   "q": "A buyer's app times out and retries a purchase. Stock updates are already atomic. What else is needed?",
   "options": [
    "Nothing, the atomic update covers it",
    "An idempotency key stored with a unique constraint",
    "A distributed lock on the user",
    "SERIALIZABLE isolation"
   ],
   "answer": 1,
   "why": "Both requests are individually valid, so atomic stock handling happily sells two. The key identifies them as one purchase."
  },
  {
   "id": "x-flash",
   "type": "explain",
   "title": "Design a flash sale",
   "prompt": "1,000 units of a sneaker go on sale at noon and 200,000 people hit Buy in the first minute. Payment takes about 3 seconds. How do you avoid overselling and keep the site up? Name the trade-offs of your choice and one alternative you rejected.",
   "rubric": "Good answers state the invariant (never sell more than 1,000), notice the single hot row, and shed or absorb load before the database (Redis atomic decrement, queue partitioned by product, waiting room, or split counters). They do not hold a database lock during payment; they use a reservation with expiry and handle payment failure or a late payment. They use idempotency keys for retries and double clicks, keep a final database guard or reconciliation if a cache gates stock, and give a concrete reason for rejecting an alternative such as pessimistic or optimistic locking at this load."
  }
 ]
},
transactions:{
 "goal": "Keep several systems consistent when one business action changes all of them, and say what happens when any step fails.",
 "mins": 25,
 "blocks": [
  {
   "md": "### The problem: paid, but no order\nPlacing an order touches three systems, each with its own database. The obvious code calls them one after another."
  },
  {
   "seq": {
    "title": "A crash halfway leaves money taken and nothing shipped",
    "actors": [
     "Order service",
     "Inventory",
     "Payments",
     "Shipping"
    ],
    "steps": [
     [
      0,
      1,
      "reserve 1 item"
     ],
     [
      1,
      0,
      "reserved"
     ],
     [
      0,
      2,
      "charge $120"
     ],
     [
      2,
      0,
      "charged"
     ],
     [
      0,
      null,
      "service crashes",
      "bad"
     ],
     [
      3,
      null,
      "never hears about it",
      "bad"
     ]
    ]
   }
  },
  {
   "md": "Nothing rolls back: each system committed its own part. A `try / catch` does not help, because a crashed process runs no catch block.\n\n### Option 0: do not distribute it\nIf orders and inventory can share one database, one ordinary transaction solves this. Say so before reaching for anything below. The patterns here are the price of splitting data apart.\n\n### Option 1: two-phase commit (2PC)\nA coordinator asks every participant to **prepare** (do the work, hold the locks, promise you can commit). Only if all say yes does it tell them to **commit**."
  },
  {
   "seq": {
    "title": "2PC when it works",
    "actors": [
     "Coordinator",
     "Orders DB",
     "Inventory DB"
    ],
    "steps": [
     [
      0,
      1,
      "prepare"
     ],
     [
      0,
      2,
      "prepare"
     ],
     [
      1,
      0,
      "yes, locked",
      "ok"
     ],
     [
      2,
      0,
      "yes, locked",
      "ok"
     ],
     [
      0,
      1,
      "commit"
     ],
     [
      0,
      2,
      "commit"
     ]
    ]
   }
  },
  {
   "seq": {
    "title": "2PC when the coordinator dies at the worst moment",
    "actors": [
     "Coordinator",
     "Orders DB",
     "Inventory DB"
    ],
    "steps": [
     [
      0,
      1,
      "prepare"
     ],
     [
      0,
      2,
      "prepare"
     ],
     [
      1,
      0,
      "yes, locked"
     ],
     [
      2,
      0,
      "yes, locked"
     ],
     [
      0,
      null,
      "crashes before deciding",
      "bad"
     ],
     [
      1,
      null,
      "stuck, still holding locks",
      "bad"
     ],
     [
      2,
      null,
      "stuck, still holding locks",
      "bad"
     ]
    ]
   }
  },
  {
   "md": "- **Good:** truly all-or-nothing, and nobody sees a half-finished state.\n- **Costs:** participants cannot decide alone after saying yes, so they **block** until the coordinator returns. Locks are held across network calls, and one slow participant slows everyone. Payment providers and most third-party APIs cannot take part.\n- **Use when:** you control all the databases and they support it, such as shards inside one database product.\n\n### Option 2: saga\nSplit the action into local transactions that each commit immediately. Give every step a **compensating action** that undoes its effect. If a step fails, run the compensations for the earlier ones, newest first."
  },
  {
   "seq": {
    "title": "Saga: shipping fails, so earlier steps are undone",
    "actors": [
     "Order service",
     "Inventory",
     "Payments",
     "Shipping"
    ],
    "steps": [
     [
      0,
      1,
      "reserve item"
     ],
     [
      1,
      0,
      "ok",
      "ok"
     ],
     [
      0,
      2,
      "charge card"
     ],
     [
      2,
      0,
      "ok",
      "ok"
     ],
     [
      0,
      3,
      "create shipment"
     ],
     [
      3,
      0,
      "failed: bad address",
      "bad"
     ],
     [
      0,
      2,
      "compensate: refund"
     ],
     [
      0,
      1,
      "compensate: release item"
     ],
     [
      0,
      null,
      "order = CANCELLED",
      "ok"
     ]
    ]
   }
  },
  {
   "md": "- **Good:** no locks held across services, and it works with third-party APIs.\n- **Costs:** there is **no isolation**. For a moment the item looks sold and the card is charged for an order that will be cancelled. Show that honestly with a status such as `PENDING`.\n- Compensations must be **idempotent** and retried until they succeed. Some things cannot be undone (an email, a shipped parcel), so put those steps **last**.\n- The saga's progress must be saved after every step, so a restarted process knows where to resume.\n\n#### Who drives the saga?\n**Orchestration:** one service holds the steps and tells the others what to do."
  },
  {
   "graph": {
    "nodes": [
     {
      "id": "o",
      "label": "Order orchestrator",
      "tech": "saves saga state",
      "kind": "service"
     },
     {
      "id": "i",
      "label": "Inventory",
      "tech": "",
      "kind": "service"
     },
     {
      "id": "p",
      "label": "Payments",
      "tech": "",
      "kind": "service"
     },
     {
      "id": "s",
      "label": "Shipping",
      "tech": "",
      "kind": "service"
     }
    ],
    "edges": [
     {
      "from": "o",
      "to": "i",
      "label": "1. reserve",
      "flow": "write"
     },
     {
      "from": "o",
      "to": "p",
      "label": "2. charge",
      "flow": "write"
     },
     {
      "from": "o",
      "to": "s",
      "label": "3. ship",
      "flow": "write"
     }
    ]
   }
  },
  {
   "md": "**Choreography:** no one is in charge. Each service reacts to the previous one's event."
  },
  {
   "graph": {
    "nodes": [
     {
      "id": "o",
      "label": "Orders",
      "tech": "emits OrderPlaced",
      "kind": "service"
     },
     {
      "id": "i",
      "label": "Inventory",
      "tech": "emits ItemReserved",
      "kind": "service"
     },
     {
      "id": "p",
      "label": "Payments",
      "tech": "emits CardCharged",
      "kind": "service"
     },
     {
      "id": "s",
      "label": "Shipping",
      "tech": "",
      "kind": "service"
     }
    ],
    "edges": [
     {
      "from": "o",
      "to": "i",
      "label": "OrderPlaced",
      "flow": "async"
     },
     {
      "from": "i",
      "to": "p",
      "label": "ItemReserved",
      "flow": "async"
     },
     {
      "from": "p",
      "to": "s",
      "label": "CardCharged",
      "flow": "async"
     }
    ]
   }
  },
  {
   "md": "| | Orchestration | Choreography |\n|---|---|---|\n| Where the flow lives | One place, easy to read | Spread across services |\n| Coupling | Orchestrator knows everyone | Services only know events |\n| Debugging a stuck order | Look at the saga state | Trace events across services |\n| Use when | Several steps, compensations matter | Two or three simple steps |\n\n### Option 3: transactional outbox\nA smaller but very common version of the problem: save the order **and** publish an event. They are two systems, so one can happen without the other."
  },
  {
   "seq": {
    "title": "Dual write: saved, but the event is lost",
    "actors": [
     "Order service",
     "Database",
     "Queue"
    ],
    "steps": [
     [
      0,
      1,
      "insert order"
     ],
     [
      1,
      0,
      "committed",
      "ok"
     ],
     [
      0,
      null,
      "crashes before publishing",
      "bad"
     ],
     [
      2,
      null,
      "no event, nothing ships",
      "bad"
     ]
    ]
   }
  },
  {
   "md": "Write the event into an **outbox table in the same local transaction** as the order. A separate relay reads the table and publishes.\n\n```\nBEGIN;\nINSERT INTO orders (id, status) VALUES (91, 'PENDING');\nINSERT INTO outbox (event_id, type, order_id) VALUES ('e-1', 'OrderPlaced', 91);\nCOMMIT;\n```"
  },
  {
   "graph": {
    "nodes": [
     {
      "id": "a",
      "label": "Order service",
      "tech": "",
      "kind": "service"
     },
     {
      "id": "db",
      "label": "Database",
      "tech": "orders + outbox",
      "kind": "database"
     },
     {
      "id": "r",
      "label": "Relay",
      "tech": "polls or reads change log",
      "kind": "worker"
     },
     {
      "id": "q",
      "label": "Queue",
      "tech": "",
      "kind": "queue"
     },
     {
      "id": "c",
      "label": "Consumer",
      "tech": "skips seen event ids",
      "kind": "worker"
     }
    ],
    "edges": [
     {
      "from": "a",
      "to": "db",
      "label": "one transaction",
      "flow": "write"
     },
     {
      "from": "db",
      "to": "r",
      "label": "new rows",
      "flow": "async"
     },
     {
      "from": "r",
      "to": "q",
      "label": "publish",
      "flow": "async"
     },
     {
      "from": "q",
      "to": "c",
      "label": "deliver",
      "flow": "async"
     }
    ]
   }
  },
  {
   "md": "- **Good:** the event exists exactly when the order does. Uses only an ordinary database transaction.\n- **Costs:** a small delay, a relay to run, and delivery is **at-least-once** (the relay can crash after publishing but before marking the row sent), so consumers must ignore repeats.\n- Reading the database's change log instead of polling is called **change data capture**.\n\n### The timeout problem\nYou ask Payments to charge, and no reply comes. Did it happen?"
  },
  {
   "seq": {
    "title": "A timeout does not mean it failed",
    "actors": [
     "Order service",
     "Payments"
    ],
    "steps": [
     [
      0,
      1,
      "charge, key = order-91"
     ],
     [
      1,
      null,
      "charge succeeds",
      "ok"
     ],
     [
      1,
      0,
      "reply lost",
      "bad"
     ],
     [
      0,
      1,
      "retry, key = order-91"
     ],
     [
      1,
      0,
      "already charged, here it is",
      "ok"
     ]
    ]
   }
  },
  {
   "md": "Retry with the **same idempotency key**, or ask for the status of that key. Never assume failure and compensate blindly. As a safety net, a **reconciliation job** compares your orders with the provider's records and flags mismatches.\n\n### Compare them\n| Approach | All-or-nothing? | Others see partial state? | If something is down | Use when |\n|---|---|---|---|---|\n| One database | Yes | No | The database is the only dependency | The data can live together |\n| Two-phase commit | Yes | No | Everyone blocks | You control every database |\n| Saga | Eventually | Yes | Waits, retries or compensates | Several services or third parties |\n| Outbox | For save + publish | Consumers lag briefly | Events wait in the table | A write must trigger an event |\n\n### How to choose\n1. Can it be **one database**? Do that.\n2. Only need \"save, then tell others\"? **Outbox**.\n3. Several services that each change something? **Saga**, using an outbox to send each step and idempotency keys on every call.\n4. Must never show partial state, and you control all the databases? **2PC**, and say what blocks."
  },
  {
   "tip": "In an interview, walk the failure points: \"if we crash after the charge but before saving, the retry uses the same key, gets the existing charge, and carries on.\" That one sentence shows more than naming the pattern."
  }
 ],
 "parts": [
  {
   "id": "q-dual",
   "type": "quiz",
   "q": "A service saves an order to its database and then publishes OrderPlaced to a queue. What guarantees the event is not lost if it crashes between the two?",
   "options": [
    "Publish first, then save",
    "Write the event to an outbox table in the same transaction, and publish it from there",
    "Wrap both calls in try/catch",
    "Add more queue replicas"
   ],
   "answer": 1,
   "why": "The order and the event commit together or not at all, and the relay keeps trying until it is published. Publishing first just flips the problem: an event for an order that was never saved."
  },
  {
   "id": "q-2pc",
   "type": "quiz",
   "q": "In two-phase commit, all participants voted yes and then the coordinator crashed. What do they do?",
   "options": [
    "Commit, since everyone agreed",
    "Roll back after a short timeout",
    "Wait, holding their locks, until they learn the decision",
    "Elect the fastest participant to decide"
   ],
   "answer": 2,
   "why": "A participant cannot know whether the coordinator already told someone else to commit, so deciding alone could break atomicity. This blocking is the main cost of 2PC."
  },
  {
   "id": "q-comp",
   "type": "quiz",
   "q": "A saga reserves stock, charges a card, then fails to create the shipment. What happens next?",
   "options": [
    "The database rolls everything back",
    "Run the compensations: refund the card, then release the stock",
    "Leave it for the customer to report",
    "Restart the saga from the beginning"
   ],
   "answer": 1,
   "why": "The earlier steps already committed, so they must be undone by new actions, newest first. Nothing rolls back by itself."
  },
  {
   "id": "q-order",
   "type": "quiz",
   "q": "A saga must reserve a seat, charge the card and email the ticket. Where should the email go?",
   "options": [
    "First, so the user knows quickly",
    "Between reserving and charging",
    "Last, after the steps that can fail",
    "It does not matter"
   ],
   "answer": 2,
   "why": "An email cannot be unsent. Put irreversible steps after everything that might force a compensation."
  },
  {
   "id": "q-timeout",
   "type": "quiz",
   "q": "A charge request to the payment provider times out. What is the safest next step?",
   "options": [
    "Mark the order failed and release the stock",
    "Retry with a new idempotency key",
    "Retry with the same idempotency key, or query its status",
    "Assume it succeeded and ship"
   ],
   "answer": 2,
   "why": "The outcome is unknown. The same key makes the retry safe whether or not the first attempt went through; a new key could charge twice."
  },
  {
   "id": "x-booking",
   "type": "explain",
   "title": "Book a trip",
   "prompt": "A booking reserves a flight, a hotel and then charges the card, each through a different service, two of them third-party. Design it so a failure at any point does not leave the customer half booked. Say what happens on a timeout and what the user sees.",
   "rubric": "Good answers use a saga (not 2PC, and say why third parties rule it out), list a compensation for each step, order steps so irreversible or hard-to-undo ones come late, persist saga state so a crash can resume, use idempotency keys on every call and treat a timeout as unknown, retry compensations until they succeed with a path for manual review, and show the user a pending status rather than claiming success early."
  }
 ]
}
};
