pthread_mutex_lock(&bsem);          // lock before checking turn

while (*threadNum != turn)          // while it is not my turn
{
    pthread_cond_wait(&waitTurn, &bsem);  // sleep and wait
}

pthread_mutex_unlock(&bsem);        // unlock after my turn arrives

std::cout << "I am child thread " << *threadNum << std::endl;  // print

pthread_mutex_lock(&bsem);          // lock before changing turn

// change turn here

pthread_cond_broadcast(&waitTurn);  // wake everyone up
pthread_mutex_unlock(&bsem);        // unlock