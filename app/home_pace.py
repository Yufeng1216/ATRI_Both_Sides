"""她的家: the time between two things. A person who has just finished something stays a while, and what
comes next has to do with it; nobody drops everything and goes to bed the moment a favour is done."""
import random

UP = 900  # s after your last words or wish during which she does not go to sleep by herself while you are there


def rest(asked, watched, alone):
    """Seconds she takes before the next thing (home/idle.js shows her meanwhile). asked: the last one was your wish;
    watched: you are there, or were a short time ago; alone: seconds since then."""
    if asked:
        return random.uniform(70, 140)
    if watched:
        return random.uniform(20, 50)
    return 60 if alone < 3 * 3600 else 240


def awake(visiting, since):
    """since: seconds since you last talked to her or asked her for something."""
    return visiting and since < UP


def before(did, asked, minutes):
    """What she comes from, as it is told to the model."""
    if not did:
        return ""
    whose = "这是主人叫你做的，" if asked else ""
    return f"你刚做完的是：{did[-1]}。{whose}做完已经歇了{f'大约 {minutes} 分钟' if minutes else '一小会儿'}。"
