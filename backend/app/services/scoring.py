def calculate_gds15_score(answers: list[str]) -> int:
    # Standard GDS-15 depression-indicative responses:
    # q1, q5, q7, q11, q13 -> "No" = 1 point
    # q2, q3, q4, q6, q8, q9, q10, q12, q14, q15 -> "Yes" = 1 point
    no_is_positive = {0, 4, 6, 10, 12}
    score = 0
    for idx, ans in enumerate(answers):
        if idx in no_is_positive and ans == "No":
            score += 1
        elif idx not in no_is_positive and ans == "Yes":
            score += 1
    return score


def calculate_gad7_score(answers: list[int]) -> int:
    return sum(answers)


def calculate_somatic_score(answers: list[int]) -> int:
    return sum(answers)
