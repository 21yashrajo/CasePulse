-- Include warm-up weeks in the window before selecting the reporting period.
CREATE VIEW scored AS
WITH prior AS (
 SELECT *, lag(day) OVER (
   PARTITION BY seller, topic ORDER BY day, id
 ) AS last_day FROM tickets
)
SELECT *, coalesce(day-last_day <= 14,0) AS repeat,
       hours > 24 AS late
FROM prior WHERE day >= 0;

SELECT topic, count(*) AS cases, sum(repeat) AS repeats,
       round(100.0*sum(repeat)/count(*),1) AS repeat_pct,
       sum(late) AS breaches, round(avg(hours),1) AS mean_hours
FROM scored GROUP BY topic ORDER BY repeats DESC;
