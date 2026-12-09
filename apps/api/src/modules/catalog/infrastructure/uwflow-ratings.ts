/**
 * Course and instructor ratings from UWFlow (external GraphQL API).
 * Missing or failed lookups fall back to 80 for every score.
 */

export async function fetchUWFlowProfRatings(instructorName: string) {
  if (!instructorName || instructorName.includes("To be Announced") || instructorName.includes("TBA")) {
    return { liked: 80, clear: 80, engaging: 80 };
  }

  // Support multiple instructors separated by commas
  const names = instructorName.split(",").map((n) => n.trim()).filter(Boolean);
  const scores = { liked: [] as number[], clear: [] as number[], engaging: [] as number[] };

  const query = `
    query getProf($name_query: String) {
      prof(where: {name: {_ilike: $name_query}}) {
        rating { liked clear engaging }
      }
    }
  `;

  for (const name of names) {
    try {
      // Logic for standardized "LastName, FirstName" format
      let firstName = "";
      let lastName = "";

      if (name.includes(",")) {
        const parts = name.split(",").map(p => p.trim());
        lastName = parts[0] || "";
        firstName = parts[1] || "";
      } else {
        // Fallback for names without commas
        const parts = name.split(/\s+/);
        firstName = parts[0] || "";
        lastName = parts[parts.length - 1] || "";
      }
      
      // Construct precise query for "FirstName LastName" storage in UWFlow
      const nameQuery = firstName && lastName ? `%${firstName}%${lastName}%` : `%${lastName || firstName}%`;

      const res = await fetch("https://uwflow.com/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" },
        body: JSON.stringify({
          operationName: "getProf",
          variables: { name_query: nameQuery },
          query,
        }),
      });

      const data = (await res.json()) as any;
      const prof = data?.data?.prof?.[0];
      
      if (prof?.rating) {
        scores.liked.push(typeof prof.rating.liked === 'number' ? prof.rating.liked * 100 : 80);
        scores.clear.push(typeof prof.rating.clear === 'number' ? prof.rating.clear * 100 : 80);
        scores.engaging.push(typeof prof.rating.engaging === 'number' ? prof.rating.engaging * 100 : 80);
      } else {
        scores.liked.push(80); scores.clear.push(80); scores.engaging.push(80);
      }
    } catch (e) {
      scores.liked.push(80); scores.clear.push(80); scores.engaging.push(80);
    }
  }

  return {
    liked: scores.liked.length ? scores.liked.reduce((a, b) => a + b, 0) / scores.liked.length : 80,
    clear: scores.clear.length ? scores.clear.reduce((a, b) => a + b, 0) / scores.clear.length : 80,
    engaging: scores.engaging.length ? scores.engaging.reduce((a, b) => a + b, 0) / scores.engaging.length : 80,
  };
}

export async function fetchUWFlowRatings(subjectCode: string, catalogNumber: string) {
  const code = `${subjectCode}${catalogNumber}`.toLowerCase().replace(/\s+/g, '');
  const url = "https://uwflow.com/graphql";
  const query = `
    query getCourse($code: String) {
      course(where: {code: {_eq: $code}}) {
        rating {
          liked
          easy
          useful
        }
      }
    }
  `;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" },
      body: JSON.stringify({ operationName: "getCourse", variables: { code }, query }),
    });
    const data = (await res.json()) as any;
    const r = data?.data?.course?.[0]?.rating;
    if (r) {
      return {
        liked: typeof r.liked === 'number' ? r.liked * 100 : 80,
        easy: typeof r.easy === 'number' ? r.easy * 100 : 80,
        useful: typeof r.useful === 'number' ? r.useful * 100 : 80,
      };
    }
    return { liked: 80, easy: 80, useful: 80 };
  } catch (e) {
    return { liked: 80, easy: 80, useful: 80 };
  }
}
