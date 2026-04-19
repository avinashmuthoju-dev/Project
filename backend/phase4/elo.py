def compute_elo(rating_a,rating_b,score_a,k=32):
    expected_a=1/(1+10**((rating_b-rating_a)/400))
    expected_b=1-expected_a
    new_a=round(rating_a+k*(score_a-expected_a))
    new_b=round(rating_b+k*((1-score_a)-expected_b))
    return new_a,new_b
