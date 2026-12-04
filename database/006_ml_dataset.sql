BEGIN;

CREATE VIEW ml.smile_preoperative_v1 AS

SELECT
    o.observation_id,
    o.raw_record_id,
    a.run_id AS validation_run_id,
    o.mapping_version,
    o.age_years,
    o.sex,
    o.laterality,

    pre.sphere_d AS pre_sphere_d,
    pre.cylinder_d AS pre_cylinder_d,
    pre.axis_deg AS pre_axis_deg,
    pre.iop_mmhg AS pre_iop_mmhg,
    pre.cct_um AS pre_cct_um,
    pre.acd_mm AS pre_acd_mm,

    pre.reported_se_d AS pre_reported_se_d,
    pre.calculated_se_d AS pre_calculated_se_d,

    ABS(
        pre.reported_se_d - pre.calculated_se_d
    ) AS pre_se_discrepancy_d,

    post.calculated_se_d AS target_se_d

FROM research.observations o

JOIN research.measurements pre
    ON o.observation_id = pre.observation_id
    AND pre.timepoint = 'preoperative'

JOIN research.measurements post
    ON o.observation_id = post.observation_id
    AND post.timepoint = '4_years'

JOIN quality.record_assessments a
    ON o.raw_record_id = a.record_id

JOIN quality.validation_runs v
    ON a.run_id = v.run_id

WHERE o.procedure_type = 'SMILE'
  AND o.mapping_version = 'mendeley-smile-1.0.0'
  AND a.run_id = '8f747ae1-aae4-417d-87ee-a8e9d05ac396'
  AND v.status = 'completed'
  AND a.status = 'flagged'
  AND post.calculated_se_d IS NOT NULL
  AND ABS(
      post.reported_se_d - post.calculated_se_d
  ) <= 0.01;

COMMENT ON VIEW ml.smile_preoperative_v1 IS
'Experimental SMILE outcome dataset with unresolved patient linkage and preoperative measurement inconsistencies';

COMMIT;
