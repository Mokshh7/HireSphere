/**
 * Computes transparent skill match between a candidate's skills and a job's requiredSkills.
 * Does not represent an automated hiring decision—used solely as a discovery aid.
 */
export function computeSkillMatch(candidateSkills = [], requiredSkills = []) {
  const reqList = Array.isArray(requiredSkills) ? requiredSkills.filter(Boolean) : [];
  if (reqList.length === 0) {
    return { percentage: null, matchedSkills: [], missingSkills: [] };
  }

  const normalizedCandidate = new Set(
    (Array.isArray(candidateSkills) ? candidateSkills : [])
      .map((s) => String(s).trim().toLowerCase())
      .filter(Boolean)
  );

  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of reqList) {
    const clean = String(skill).trim();
    const lower = clean.toLowerCase();
    const isMatched =
      normalizedCandidate.has(lower) ||
      Array.from(normalizedCandidate).some(
        (cand) => (cand.length > 2 && lower.includes(cand)) || (lower.length > 2 && cand.includes(lower))
      );

    if (isMatched) {
      matchedSkills.push(clean);
    } else {
      missingSkills.push(clean);
    }
  }

  const percentage = Math.round((matchedSkills.length / reqList.length) * 100);
  return { percentage, matchedSkills, missingSkills };
}
