-- Review-capacity view: suppress small zones and prioritise modelled productivity.
CREATE VIEW IF NOT EXISTS analyst_pressing_queue AS
SELECT
    third,
    channel,
    pressures,
    ROUND(actual_regain_rate * 100, 1) AS observed_regain_pct,
    ROUND(reliable_regain_rate * 100, 1) AS conservative_regain_pct,
    ROUND(shot_rate * 100, 1) AS post_regain_shot_pct
FROM pressure_zones
WHERE pressures >= 20
ORDER BY reliable_regain_rate DESC, pressures DESC;
