const techQaTopics = [
  ["qa-java", "Java Interview Questions", "Java", [
    { question: "Explain JVM, JRE, and JDK.", answer: "JVM executes bytecode; JRE = JVM + standard libraries to run Java apps; JDK = JRE + compiler (javac) and dev tools.", level: "Basic" },
    { question: "How does HashMap work internally in Java 8+?", answer: "Keys are hashed to bucket indices. Collisions form a linked list, which converts to a balanced Red-Black Tree once bucket size exceeds TREEIFY_THRESHOLD (8).", level: "Intermediate" },
    { question: "Difference between synchronized, volatile, and AtomicInteger?", answer: "volatile ensures visibility across threads without atomicity; synchronized provides mutual exclusion + visibility; AtomicInteger uses lock-free CAS.", level: "Advanced" },
    { question: "Your API endpoint builds a large CSV response in a loop. Would you use String or StringBuilder?", answer: "StringBuilder, because String creates a new object on every '+' concatenation (O(n^2) copying), whereas StringBuilder mutates an internal buffer in O(n).", level: "Scenario-based" },
  ]],
  ["qa-python", "Python Interview Questions", "Python", [
    { question: "Difference between list, tuple, and set in Python?", answer: "Lists are mutable ordered sequences; tuples are immutable ordered sequences (hashable if elements are); sets store unique unordered hashable items with O(1) average lookup.", level: "Basic" },
    { question: "What is the Global Interpreter Lock (GIL)?", answer: "In CPython, GIL allows only one thread to execute Python bytecode at a time per process; use multiprocessing for CPU-bound work and asyncio/threads for I/O-bound work.", level: "Intermediate" },
    { question: "How do decorators and generators work?", answer: "Decorators wrap functions to extend behavior; generators yield values lazily one at a time using 'yield', saving memory on large streams.", level: "Advanced" },
  ]],
  ["qa-c-cpp", "C and C++ Interview Questions", "C & C++", [
    { question: "Difference between pointer and reference in C++?", answer: "Pointers hold memory addresses, can be NULL, and can be reassigned. References are non-null aliases bound at initialization.", level: "Basic" },
    { question: "How do virtual functions and vtables work?", answer: "Classes with virtual methods maintain a vtable of function pointers and each object holds a hidden vptr for runtime dynamic dispatch.", level: "Intermediate" },
    { question: "Explain RAII and smart pointers (unique_ptr vs shared_ptr).", answer: "RAII ties resource lifetime to object scope. unique_ptr enforces single ownership; shared_ptr uses atomic reference counting.", level: "Advanced" },
  ]],
  ["qa-dbms", "DBMS Interview Questions", "DBMS", [
    { question: "What are primary, candidate, and foreign keys?", answer: "Candidate keys uniquely identify rows; one is chosen as Primary Key; Foreign Key references a primary/unique key in another table.", level: "Basic" },
    { question: "Explain ACID properties and isolation anomalies.", answer: "Atomicity, Consistency, Isolation, Durability protect data integrity; weak isolation can expose dirty, non-repeatable, or phantom reads.", level: "Intermediate" },
  ]],
  ["qa-sql", "SQL Interview Questions", "SQL", [
    { question: "Compare INNER JOIN, LEFT JOIN, and UNION.", answer: "JOINs combine columns horizontally based on a key; UNION stacks compatible query result sets vertically and removes duplicates (UNION ALL keeps duplicates).", level: "Basic" },
    { question: "Write a query to find duplicate emails in a users table.", answer: "SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;", level: "Intermediate" },
  ]],
  ["qa-os", "Operating System Interview Questions", "Operating Systems", [
    { question: "What is thrashing?", answer: "Excessive paging where the OS spends more CPU time swapping pages in and out of RAM than executing instructions.", level: "Intermediate" },
    { question: "Explain user mode vs kernel mode and system calls.", answer: "User mode restricts direct hardware access; system calls trap safely into kernel mode to perform privileged I/O or process operations.", level: "Basic" },
  ]],
  ["qa-cn", "Computer Networks Interview Questions", "Computer Networks", [
    { question: "Compare TCP and UDP with real examples.", answer: "TCP guarantees reliable ordered delivery (HTTP, SSH); UDP prioritizes low latency without handshake/retransmission (DNS, video calls).", level: "Basic" },
    { question: "What is CORS and why do browsers enforce it?", answer: "Cross-Origin Resource Sharing lets servers opt in via Access-Control-Allow-* headers so browsers allow cross-origin API requests safely.", level: "Scenario-based" },
  ]],
  ["qa-oop", "OOP Interview Questions", "OOP", [
    { question: "Explain polymorphism and why interfaces help decoupling.", answer: "Polymorphism lets callers invoke a common interface method while concrete subclasses supply specialized behavior.", level: "Basic" },
    { question: "Why might deep inheritance cause problems compared to composition?", answer: "Subclasses tightly couple to parent internals; composition lets behavior be swapped at runtime via interfaces.", level: "Scenario-based" },
  ]],
  ["qa-dsa", "DSA Interview Questions", "DSA", [
    { question: "How do you detect and remove a cycle or find middle of a linked list?", answer: "Slow & fast pointers: middle is slow when fast reaches end; cycle exists if slow == fast.", level: "Basic" },
    { question: "When would you pick a Trie over a HashMap?", answer: "When you need prefix matching, autocomplete, or lexicographical string retrieval.", level: "Intermediate" },
  ]],
  ["qa-web", "Web Development Interview Questions", "Web Development", [
    { question: "Explain JWT authentication with HTTP-only cookies vs localStorage.", answer: "HTTP-only cookies cannot be read by JavaScript (mitigating XSS token theft), while SameSite and CORS credentials protect cross-site requests.", level: "Intermediate" },
    { question: "What is the Virtual DOM and React reconciliation?", answer: "React compares lightweight UI trees in memory and batches minimal updates to the real DOM.", level: "Basic" },
  ]],
  ["qa-se", "Software Engineering Interview Questions", "Software Engineering", [
    { question: "Compare Agile Scrum and Waterfall.", answer: "Waterfall follows sequential upfront phases; Agile delivers iterative increments in sprints with continuous feedback.", level: "Basic" },
    { question: "How do you investigate a 500 error reported in production?", answer: "Check server logs/correlation ID, reproduce in staging with sanitized payload, verify DB connectivity/validation edge cases, add a regression test, and patch.", level: "Scenario-based" },
  ]],
].map(([slug, title, topic, questions], idx) => ({
  slug,
  title,
  summary: `Subject-wise ${topic} interview question bank organized across Basic, Intermediate, Advanced, and Scenario-based levels.`,
  description: `Prepare for technical interviews with structured ${topic} Q&As and practical explanations.`,
  category: "technical-qa",
  subcategory: topic,
  moduleName: topic,
  topic,
  difficulty: idx % 2 === 0 ? "Beginner" : "Intermediate",
  resourceType: "question-bank",
  order: idx + 1,
  estimatedDuration: 20,
  isPublished: true,
  visibility: "published",
  tags: ["technical-qa", topic.toLowerCase()],
  content: {
    overview: `Curated ${topic} questions frequently discussed in campus technical interviews.`,
    interviewQuestions: questions,
    revisionNotes: [`Be ready to explain ${topic} concepts using concrete examples from your projects.`],
  },
}));

const COMPANY_LIST = [
  ["Google", "Global technology company focused on Search, Cloud, Android, AI, and large-scale distributed systems.", ["DSA (Graphs, Trees, DP, Sliding Window)", "System Design basics & Complexity Analysis", "Clean production coding in Java/C++/Python"], ["Logical problem solving", "Time & space trade-off reasoning"], ["Googleyness / teamwork under ambiguity", "Describe a complex bug you resolved"], "Solve medium/hard graph, tree, and DP problems cleanly without hints."],
  ["Microsoft", "Global software & cloud company building Azure, Microsoft 365, developer tools, and enterprise AI.", ["DSA (Arrays, Trees, Linked Lists, DP)", "OOP & Low-Level Design", "OS & DBMS fundamentals"], ["Algorithmic debugging & edge cases", "Code modularity"], ["Why Microsoft?", "Tell me about a project where you iterated on feedback"], "Focus on clean, bug-free code, test cases, and strong OOP/CS fundamentals."],
  ["Amazon", "Global e-commerce and AWS cloud leader emphasizing customer obsession and scalable backend services.", ["DSA (Trees, Graphs, Heaps, Sliding Window)", "Leadership Principles (STAR stories)", "OOP & DBMS"], ["Problem decomposition", "Complexity optimization"], ["Customer obsession story", "Tell me about a time you disagreed and committed"], "Prepare 6–8 crisp STAR behavioral stories mapped to core engineering ownership."],
  ["TCS", "Global IT services and consulting enterprise serving banking, retail, telecom, and public sectors.", ["Programming fundamentals (C/Java/Python)", "SQL & DBMS basics", "OOP & SDLC"], ["Quantitative Aptitude (Percentages, Time & Work, Ratios)", "Logical & Verbal Reasoning"], ["Willingness to learn new stacks", "Final-year project walkthrough"], "Practice timed quantitative + logical aptitude sets alongside basic coding problems."],
  ["Infosys", "Global digital consulting and next-gen IT services leader with structured fresher training programs.", ["OOP, DBMS & SQL queries", "Pseudocode tracing", "Strings, Arrays & Sorting"], ["Analytical puzzles & Syllogisms", "Verbal comprehension"], ["Adaptability & relocation readiness", "Strengths and teamwork"], "Master pseudocode output prediction, SQL joins, and medium array/string coding."],
  ["Wipro", "Global technology services and consulting organization across cloud, data, and engineering services.", ["Core Java / Python / C fundamentals", "DBMS normalization & OS basics", "Array & string manipulation"], ["Quantitative & Logical reasoning", "Written/Verbal communication"], ["Tell me about yourself", "Career goals & project role"], "Focus on clear communication, strong basics in one programming language, and aptitude speed."],
  ["Accenture", "Global professional services firm specializing in digital transformation, cloud, and consulting.", ["Pseudocode & Flowcharts", "Cloud/Web & Networking basics", "Core coding fundamentals"], ["Cognitive & Analytical reasoning", "Verbal ability"], ["Client-first mindset", "Handling tight project deadlines"], "Practice pseudocode reading, common CS fundamentals, and structured situational answers."],
  ["Deloitte", "Global advisory, consulting, risk, and technology assurance organization.", ["SQL, Data modeling & Analytics", "SDLC & Software Testing", "Web/Backend project architecture"], ["Data interpretation & Business math", "Logical reasoning"], ["Communication & stakeholder clarity", "Why consulting / technology advisory?"], "Highlight analytical thinking, crisp communication, and real project impact."],
  ["Cognizant", "Multinational IT consulting and digital engineering company across healthcare, finance, and cloud.", ["Java / Python / SQL fundamentals", "OOP & DBMS", "Debugging & basic DSA"], ["Quantitative aptitude", "Logical reasoning & Verbal"], ["Team collaboration story", "Explain your academic project"], "Be thorough with SQL queries, OOP concepts, and basic array/string coding."],
  ["Capgemini", "Global partner for digital transformation, cloud engineering, and enterprise platforms.", ["Pseudocode & Data Structures", "Java / C++ / SQL basics", "OS & Computer Networks"], ["Quantitative aptitude", "Spoken/Written English & Reasoning"], ["Adaptability & learning agility", "Strengths & weaknesses"], "Practice pseudocode, foundational CS concepts, and clear spoken English."],
  ["IBM", "Enterprise technology & hybrid cloud/AI company spanning Red Hat, enterprise software, and consulting.", ["DSA basics & Coding", "Linux, OS, DBMS & Cloud concepts", "REST APIs & SDLC"], ["Number series, cognitive & verbal", "Problem solving"], ["Why IBM?", "Describe an innovative project you built"], "Prepare solid CS fundamentals, clean coding, and curiosity around cloud/software engineering."],
  ["HCL", "Global engineering, cloud, and IT services organization.", ["C / Java / Python fundamentals", "DBMS, OS & Networking", "Basic coding & debugging"], ["Quantitative & Logical aptitude", "Verbal ability"], ["Relocation & shift flexibility", "Project responsibilities"], "Review core CS definitions, SQL basics, and standard HR questions thoroughly."],
];

const companyTopics = COMPANY_LIST.map(
  ([name, overview, techTopics, aptTopics, hrQs, codingRec], idx) => ({
    slug: `company-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title: `${name} Interview Preparation Guide`,
    summary: `General preparation roadmap, technical/aptitude focus areas, and fresher checklist for ${name}.`,
    description: `Prepare systematically for ${name} campus recruitment drives.`,
    category: "company",
    subcategory: "Company Guides",
    moduleName: name,
    topic: name,
    companyName: name,
    difficulty: idx < 3 ? "Advanced" : "Intermediate",
    resourceType: "company-guide",
    order: idx + 1,
    estimatedDuration: 20,
    isPublished: true,
    visibility: "published",
    tags: ["company", name.toLowerCase(), "placement-guide"],
    content: {
      overview,
      companyMeta: {
        overview,
        recruitmentProcess: [
          "Pre-Placement Talk & Eligibility Registration",
          "Online Assessment (Aptitude and/or Coding)",
          "Technical Interview Round(s)",
          "HR / Managerial Interview Round",
        ],
        assessmentStages: [
          "Stage 1: Resume & Academic Eligibility Screening",
          "Stage 2: Online Aptitude / Coding Evaluation",
          "Stage 3: Core CS, Project & Coding Technical Discussion",
          "Stage 4: Behavioral & HR Alignment",
        ],
        technicalTopics: techTopics,
        aptitudeTopics: aptTopics,
        hrQuestions: hrQs,
        codingRecommendations: [codingRec],
        lastVerifiedAt: "2026-11-27",
        disclaimer:
          "General Preparation Guidance: Stages, topics, and question styles vary by campus drive, job role, and hiring year. Always check the official Placement Cell drive notice for verified criteria.",
      },
      checklist: [
        `Reviewed ${name} core technical topics`,
        "Practiced 2–3 timed coding/aptitude sets",
        "Prepared concise 2-minute walkthrough of top project",
        "Verified resume details against official drive notice",
      ],
      revisionNotes: [
        "Always check the specific drive's official eligibility notice before applying.",
      ],
    },
  })
);

module.exports = [...techQaTopics, ...companyTopics];
