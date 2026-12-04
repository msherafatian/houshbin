import argparse
from decimal import Decimal

import psycopg

MAPPING_VERSION = "mendeley-smile-1.0.0"


def number(data, field):
    value = data.get(field)

    if value is None or str(value).strip() == "":
        return None

    result = Decimal(str(value))

    if not result.is_finite():
        raise ValueError(f"Invalid number: {field}")

    return result


def main():

    parser = argparse.ArgumentParser()
    parser.add_argument("--run-id", required=True)
    args = parser.parse_args()

    with psycopg.connect("dbname=houshbin") as conn:
        with conn.cursor() as cur:

            cur.execute(
                """
                SELECT r.record_id, r.original_data
                FROM raw.records r
                JOIN quality.record_assessments a
                    ON r.record_id = a.record_id
                JOIN quality.validation_runs v
                    ON a.run_id = v.run_id
                WHERE a.run_id = %s
                  AND v.status = 'completed'
                  AND a.status = 'flagged'
                  AND r.original_data->>'SMILE' = '1'
                ORDER BY r.row_number
                """,
                (args.run_id,)
            )

            records = cur.fetchall()

            if not records:
                raise ValueError("No eligible SMILE records")

            observations = 0
            measurements = 0

            for record_id, data in records:

                sex = {
                    Decimal("1"): "male",
                    Decimal("2"): "female"
                }.get(
                    number(data, "Male1_Female2"),
                    "unknown"
                )

                laterality = {
                    Decimal("1"): "right",
                    Decimal("2"): "left"
                }.get(
                    number(data, "Right1_Left2"),
                    "unknown"
                )

                cur.execute(
                    """
                    INSERT INTO research.observations
                    (
                        raw_record_id,
                        mapping_version,
                        procedure_type,
                        age_years,
                        sex,
                        laterality,
                        ablation_depth_um
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (
                        raw_record_id, mapping_version
                    )
                    DO NOTHING
                    RETURNING observation_id
                    """,
                    (
                        record_id,
                        MAPPING_VERSION,
                        "SMILE",
                        number(data, "Age"),
                        sex,
                        laterality,
                        number(data, "Ablation")
                    )
                )

                result = cur.fetchone()

                if result is None:
                    continue

                observation_id = result[0]
                observations += 1

                timepoints = [
                    (
                        "preoperative",
                        "pre_Sph",
                        "pre_cyl",
                        "pre_axis",
                        "Pre_SpE",
                        "pre_IOP",
                        "pre_CCT",
                        "Pre_ACD"
                    ),
                    (
                        "1_week",
                        "1wk_fu_sph",
                        "1wk_fu_cyl",
                        "1wk_fu_axis",
                        "1wk_SE_post",
                        None,
                        None,
                        None
                    ),
                    (
                        "4_years",
                        "4yr_fu_sph",
                        "4yr_fu_cyl",
                        "4yr_fu_asix",
                        "4yr_fu_SE_FU",
                        "4yr_fu_IOP",
                        None,
                        None
                    )
                ]

                for (
                    timepoint, sph, cyl, axis,
                    se, iop, cct, acd
                ) in timepoints:

                    cur.execute(
                        """
                        INSERT INTO research.measurements
                        (
                            observation_id,
                            timepoint,
                            sphere_d,
                            cylinder_d,
                            axis_deg,
                            reported_se_d,
                            iop_mmhg,
                            cct_um,
                            acd_mm
                        )
                        VALUES (
                            %s, %s, %s, %s, %s,
                            %s, %s, %s, %s
                        )
                        """,
                        (
                            observation_id,
                            timepoint,
                            number(data, sph),
                            number(data, cyl),
                            number(data, axis),
                            number(data, se),
                            number(data, iop),
                            number(data, cct),
                            number(data, acd)
                        )
                    )

                    measurements += 1

    print("HOUSHBIN Research Standardization")
    print(f"Mapping version: {MAPPING_VERSION}")
    print(f"Validation run: {args.run_id}")
    print(f"Candidate records: {len(records)}")
    print(f"New observations: {observations}")
    print(f"New measurements: {measurements}")
    print("Standardization completed successfully.")


if __name__ == "__main__":
    main()
