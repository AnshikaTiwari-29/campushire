import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileDown,
  Lightbulb,
} from "lucide-react";
import { formatCategoryLabel, getDifficultyBadgeClass } from "./hubUtils";

/**
 * Individual Lesson & Company Preparation Detail viewer with completion, bookmark, and prev/next navigation.
 */
function LessonView({
  resource,
  navigation,
  onBack,
  onOpenLesson,
  onToggleComplete,
  onToggleBookmark,
  busyAction,
}) {
  const [qaFilter, setQaFilter] = useState("All");
  const [openQaMap, setOpenQaMap] = useState({ 0: true });
  const [checkedItems, setCheckedItems] = useState({});

  if (!resource) return null;

  const content = resource.content || {};
  const companyMeta = content.companyMeta;
  const isCompanyGuide =
    resource.resourceType === "company-guide" &&
    Boolean(companyMeta?.overview || companyMeta?.recruitmentProcess?.length);

  const questions = Array.isArray(content.interviewQuestions)
    ? content.interviewQuestions
    : [];
  const filteredQuestions =
    qaFilter === "All"
      ? questions
      : questions.filter((q) => (q.level || "Basic") === qaFilter);

  const toggleQa = (idx) => {
    setOpenQaMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleChecklist = (idx) => {
    setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const externalHref = resource.externalUrl || resource.link || "";

  return (
    <div className="hub-lesson-shell">
      <div className="hub-lesson-topbar">
        <button type="button" className="secondary-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          Back to {formatCategoryLabel(resource.category)}
        </button>

        <div className="hub-lesson-actions">
          <button
            type="button"
            className={`secondary-btn ${resource.isBookmarked ? "hub-btn-bookmarked" : ""}`}
            disabled={busyAction}
            onClick={() => onToggleBookmark(resource)}
          >
            <Bookmark size={15} />
            {resource.isBookmarked ? "Bookmarked" : "Bookmark"}
          </button>

          <button
            type="button"
            className={`workspace-save-btn ${resource.isCompleted ? "hub-btn-completed" : ""}`}
            disabled={busyAction}
            onClick={() => onToggleComplete(resource)}
          >
            <CheckCircle2 size={15} />
            {resource.isCompleted ? "Completed" : "Mark as Completed"}
          </button>
        </div>
      </div>

      <article className="dash-panel hub-lesson-article">
        <div className="hub-lesson-meta">
          <span className="status-pill neutral">
            {formatCategoryLabel(resource.category)}
          </span>
          {resource.moduleName && (
            <span className="status-pill neutral">{resource.moduleName}</span>
          )}
          <span className={getDifficultyBadgeClass(resource.difficulty)}>
            {resource.difficulty}
          </span>
          <span className="hub-duration-pill">
            <Clock size={13} />
            {resource.estimatedDuration || 15} min
          </span>
        </div>

        <h1 className="hub-lesson-title">{resource.title}</h1>
        <p className="hub-lesson-summary">
          {content.overview || resource.description || resource.summary}
        </p>

        {resource.learningObjectives?.length > 0 && (
          <div className="hub-callout-box">
            <h3>Learning Objectives</h3>
            <ul>
              {resource.learningObjectives.map((obj) => (
                <li key={obj}>{obj}</li>
              ))}
            </ul>
          </div>
        )}

        {isCompanyGuide && (
          <div className="hub-company-guide">
            <div className="hub-company-disclaimer">
              <AlertTriangle size={18} />
              <div>
                <strong>General Preparation Guidance</strong>
                <p>
                  {companyMeta.disclaimer ||
                    "Stages and focus areas below are general placement preparation guidance and may vary by campus drive, role, and year."}
                </p>
                {companyMeta.lastVerifiedAt && (
                  <small>Last verified: {companyMeta.lastVerifiedAt}</small>
                )}
              </div>
            </div>

            <div className="hub-company-grid">
              <div className="hub-subcard">
                <h3>
                  <Building2 size={16} /> Company Overview
                </h3>
                <p>{companyMeta.overview}</p>
              </div>

              {companyMeta.recruitmentProcess?.length > 0 && (
                <div className="hub-subcard">
                  <h3>General Recruitment Process</h3>
                  <ol>
                    {companyMeta.recruitmentProcess.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}

              {companyMeta.assessmentStages?.length > 0 && (
                <div className="hub-subcard">
                  <h3>Common Assessment Stages</h3>
                  <ul>
                    {companyMeta.assessmentStages.map((stage) => (
                      <li key={stage}>{stage}</li>
                    ))}
                  </ul>
                </div>
              )}

              {companyMeta.technicalTopics?.length > 0 && (
                <div className="hub-subcard">
                  <h3>Technical Preparation Topics</h3>
                  <ul>
                    {companyMeta.technicalTopics.map((topic) => (
                      <li key={topic}>{topic}</li>
                    ))}
                  </ul>
                </div>
              )}

              {companyMeta.aptitudeTopics?.length > 0 && (
                <div className="hub-subcard">
                  <h3>Aptitude &amp; Reasoning Focus</h3>
                  <ul>
                    {companyMeta.aptitudeTopics.map((topic) => (
                      <li key={topic}>{topic}</li>
                    ))}
                  </ul>
                </div>
              )}

              {companyMeta.hrQuestions?.length > 0 && (
                <div className="hub-subcard">
                  <h3>Common HR Discussion Topics</h3>
                  <ul>
                    {companyMeta.hrQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {companyMeta.codingRecommendations?.length > 0 && (
              <div className="hub-callout-box">
                <h3>Coding Practice Recommendations</h3>
                <ul>
                  {companyMeta.codingRecommendations.map((rec) => (
                    <li key={rec}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {content.definitions?.length > 0 && (
          <section className="hub-lesson-section">
            <h2>Important Definitions</h2>
            <div className="hub-definitions-grid">
              {content.definitions.map((def) => (
                <div className="hub-def-card" key={def.term}>
                  <strong>{def.term}</strong>
                  <p>{def.definition}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {content.sections?.map((sec, idx) => (
          <section className="hub-lesson-section" key={`${sec.heading}-${idx}`}>
            {sec.heading && <h2>{sec.heading}</h2>}
            {sec.body && <p className="hub-prewrap">{sec.body}</p>}

            {sec.callout && (
              <div className="hub-inline-callout">
                <Lightbulb size={16} />
                <span>{sec.callout}</span>
              </div>
            )}

            {sec.table?.headers?.length > 0 && (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      {sec.table.headers.map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(sec.table.rows || []).map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sec.code && (
              <pre className="hub-code-block">
                <code>{sec.code}</code>
              </pre>
            )}
          </section>
        ))}

        {content.examples?.length > 0 && (
          <section className="hub-lesson-section">
            <h2>Worked Examples &amp; Coding Problems</h2>
            <div className="hub-examples-stack">
              {content.examples.map((ex, idx) => (
                <div className="hub-example-card" key={`${ex.title}-${idx}`}>
                  <div className="hub-example-head">
                    <h3>{ex.title || `Example ${idx + 1}`}</h3>
                    <div className="hub-example-badges">
                      {ex.difficulty && (
                        <span className={getDifficultyBadgeClass(ex.difficulty)}>
                          {ex.difficulty}
                        </span>
                      )}
                      {ex.timeComplexity && (
                        <span className="status-pill neutral">
                          Time: {ex.timeComplexity}
                        </span>
                      )}
                      {ex.spaceComplexity && (
                        <span className="status-pill neutral">
                          Space: {ex.spaceComplexity}
                        </span>
                      )}
                    </div>
                  </div>
                  {ex.constraints && (
                    <p className="dash-muted-line">Constraints: {ex.constraints}</p>
                  )}
                  {ex.input && (
                    <p>
                      <strong>Input:</strong> {ex.input}
                    </p>
                  )}
                  {ex.output && (
                    <p>
                      <strong>Expected Output:</strong> {ex.output}
                    </p>
                  )}
                  {ex.approach && (
                    <p>
                      <strong>Approach:</strong> {ex.approach}
                    </p>
                  )}
                  {ex.explanation && (
                    <p>
                      <strong>Explanation:</strong> {ex.explanation}
                    </p>
                  )}
                  {ex.code && (
                    <pre className="hub-code-block">
                      <code>{ex.code}</code>
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {questions.length > 0 && (
          <section className="hub-lesson-section">
            <div className="dash-panel-head">
              <h2>Interview Questions &amp; Answers</h2>
              <div className="hub-qa-filters">
                {["All", "Basic", "Intermediate", "Advanced", "Scenario-based"].map(
                  (lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={`hub-chip-btn ${qaFilter === lvl ? "active" : ""}`}
                      onClick={() => setQaFilter(lvl)}
                    >
                      {lvl}
                    </button>
                  )
                )}
              </div>
            </div>

            {filteredQuestions.length > 0 ? (
              <div className="hub-qa-list">
                {filteredQuestions.map((qa, idx) => {
                  const isOpen = Boolean(openQaMap[idx]);
                  return (
                    <div className="hub-qa-item" key={`${qa.question}-${idx}`}>
                      <button
                        type="button"
                        className="hub-qa-trigger"
                        onClick={() => toggleQa(idx)}
                      >
                        <div>
                          <span className="status-pill neutral">{qa.level || "Basic"}</span>
                          <strong>{qa.question}</strong>
                        </div>
                        {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                      </button>

                      {isOpen && (
                        <div className="hub-qa-body">
                          {qa.intent && (
                            <p>
                              <strong>What the interviewer checks:</strong> {qa.intent}
                            </p>
                          )}
                          {qa.structure && (
                            <p>
                              <strong>How to structure your answer:</strong>{" "}
                              {qa.structure}
                            </p>
                          )}
                          {qa.answer && (
                            <p>
                              <strong>Answer / Sample Response:</strong> {qa.answer}
                            </p>
                          )}
                          {qa.personalizationTips && (
                            <p>
                              <strong>Personalization Tip:</strong>{" "}
                              {qa.personalizationTips}
                            </p>
                          )}
                          {qa.mistakesToAvoid?.length > 0 && (
                            <div>
                              <strong>Common Mistakes to Avoid:</strong>
                              <ul>
                                {qa.mistakesToAvoid.map((m) => (
                                  <li key={m}>{m}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="dash-muted-line">
                No questions in this filter level for this lesson.
              </p>
            )}
          </section>
        )}

        {content.checklist?.length > 0 && (
          <section className="hub-lesson-section">
            <h2>Preparation Checklist</h2>
            <div className="hub-checklist">
              {content.checklist.map((item, idx) => (
                <label className="hub-check-row" key={item}>
                  <input
                    type="checkbox"
                    checked={Boolean(checkedItems[idx])}
                    onChange={() => toggleChecklist(idx)}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </section>
        )}

        {content.revisionNotes?.length > 0 && (
          <section className="hub-revision-box">
            <h3>Revision Notes</h3>
            <ul>
              {content.revisionNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </section>
        )}

        {(externalHref || resource.attachment?.url) && (
          <section className="hub-lesson-links">
            {externalHref && (
              <a
                href={externalHref}
                target="_blank"
                rel="noreferrer"
                className="secondary-btn"
              >
                <ExternalLink size={15} />
                Open External Resource
              </a>
            )}
            {resource.attachment?.url && (
              <a
                href={resource.attachment.url}
                target="_blank"
                rel="noreferrer"
                className="secondary-btn"
              >
                <FileDown size={15} />
                {resource.attachment.fileName || "Open Attachment"}
              </a>
            )}
          </section>
        )}

        <div className="hub-lesson-footer-nav">
          {navigation?.prevLesson ? (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => onOpenLesson(navigation.prevLesson._id)}
            >
              <ArrowLeft size={15} />
              Previous: {navigation.prevLesson.title}
            </button>
          ) : (
            <span />
          )}

          {navigation?.nextLesson && (
            <button
              type="button"
              className="primary-btn"
              onClick={() => onOpenLesson(navigation.nextLesson._id)}
            >
              Next: {navigation.nextLesson.title}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </article>
    </div>
  );
}

export default LessonView;
