import copy
import json
import math
import random
from collections import defaultdict

import numpy as np
from scipy.optimize import minimize
from scipy.stats import stats, kurtosis
import metrics_utils
import utils
from utils import runEFPA


def generate_data_with_kurtosis(target_kurtosis_range=(-1.1, -0.9), size=4, data_range=(0, 100), num_samples=1):
    """
    生成峰度在指定范围内的数据列表

    参数:
    - target_kurtosis_range: 目标峰度范围(默认0.9-1.1)
    - size: 每个列表的数据量(默认100)
    - data_range: 数据范围(默认0-100)
    - num_samples: 要生成的列表数量(默认1)

    返回:
    - 包含num_samples个列表的列表，每个列表满足峰度要求
    """
    results = []

    for _ in range(num_samples):
        # 初始随机数据
        data = np.random.randint(data_range[0], data_range[1] + 1, size)

        # 调整数据以满足峰度要求
        def objective(x):
            current_kurtosis = stats.kurtosis(x, fisher=False)  # 使用Pearson定义(正态分布=3)
            target = np.mean(target_kurtosis_range) + 3  # 转换为Pearson定义
            return (current_kurtosis - target) ** 2

        # 优化调整数据
        bounds = [(data_range[0], data_range[1]) for _ in range(size)]
        res = minimize(objective, data, bounds=bounds, method='L-BFGS-B')

        # 四舍五入为整数
        adjusted_data = np.round(res.x).astype(int)
        adjusted_data = np.clip(adjusted_data, data_range[0], data_range[1])

        # 检查最终峰度
        final_kurtosis = stats.kurtosis(adjusted_data, fisher=False) - 3  # 转换为超额峰度
        if target_kurtosis_range[0] <= final_kurtosis <= target_kurtosis_range[1]:
            results.append(adjusted_data.tolist())
        else:
            # 如果未满足要求，可以重试或接受近似值
            results.append(adjusted_data.tolist())

    return results if num_samples > 1 else results[0]

def cosine_similarity_np(vec1, vec2):
    """使用NumPy计算余弦相似度"""
    vec1 = np.array(vec1)
    vec2 = np.array(vec2)

    dot_product = np.dot(vec1, vec2)
    norm1 = np.linalg.norm(vec1)
    norm2 = np.linalg.norm(vec2)

    if norm1 == 0 or norm2 == 0:
        return 0.0

    return dot_product / (norm1 * norm2)

lengths = range(2, 20)
result_lists = []
for i in range(4):
    result_lists.append(generate_data_with_kurtosis(target_kurtosis_range=(-2.1, -1.9), size=random.randint(6, 20), num_samples=1))
    result_lists.append(generate_data_with_kurtosis(target_kurtosis_range=(-1.1, -0.9), size=random.randint(6, 20), num_samples=1))
    result_lists.append(generate_data_with_kurtosis(target_kurtosis_range=(-0.1, 0.1), size=random.randint(6, 20), num_samples=1))
    result_lists.append(generate_data_with_kurtosis(target_kurtosis_range=(0.9, 1.1), size=random.randint(6, 20), num_samples=1))
    result_lists.append(generate_data_with_kurtosis(target_kurtosis_range=(1.9, 2.1), size=random.randint(6, 20), num_samples=1))
# result_lists = result_lists[:20]
print(len(result_lists))
# algorithm_list1 = ['DAWA', 'Privelet', 'MWEM', 'Laplace', 'PHP', 'EFPA', 'DPcube', 'AHP']#['DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']
algorithm_list = ['DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']
epsilon_list = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0] #
cur_epsilon_list = [0.1,0.3,0.5,0.7,0.9] #

metrics_type_map = {
    # // utility_extra_epsilon 0.2
    # // O [percent]
    # // S [scope]
    # // T [percent, scope]
    # // V [scope]
    'Max_element_C': 'O',
    'Max_element_significance_S': 'S',
    'Min_element_C': 'O',
    'Min_element_significance_S': 'S',
    'Outliers_element_C': 'O',
    'Outliers_element_significance_S': 'S',
    'Skewness_value_C': 'T',
    'Skewness_value_S': 'V',
    'Discreteness_value_C': 'T',
    'Discreteness_value_S': 'V',
    'Heavy_Tailedness_value_C': 'T',
    'Heavy_Tailedness_value_S': 'V',
    'Rank_element_C': 'O',
    'Rank_element_S': 'V',
    'Max_value_C': 'T',
    'Max_value_S': 'V',
    'Min_value_C': 'T',
    'Min_value_S': 'V',
    'Outliers_value_C': 'T',
    'Outliers_value_S': 'V',
    'Clusters_element_C': 'O',
    'Clusters_element_significance_S': 'S',
    'MSE_value_C': 'T',
    'MSE_value_S': 'V',
    'MAE_value_C': 'T',
    'MAE_value_S': 'V',
}

def get_avg_dp_output(data, metric, algorithm, epsilon, time, metrics_type):
    func = getattr(utils, 'run' + algorithm)
    metric_func = getattr(metrics_utils, metric)
    error = 0
    for i in range(time):
        noise_data = func(data, epsilon)
        if metrics_type == 'O':
            error += metric_func(data, noise_data) / time
        elif metrics_type == 'S':
            error += metric_func(data, noise_data) / time
        elif metrics_type == 'T':
            error += metric_func(data, noise_data, 0.5) / time
        elif metrics_type == 'V':
            error += metric_func(data, noise_data) / time
    return error
metrics = [
    'Max_element_C', 'Max_element_significance_S',
    'Min_element_C', 'Min_element_significance_S',
    'Outliers_element_C', 'Outliers_element_significance_S',
    'Skewness_value_C', 'Skewness_value_S',
    'Discreteness_value_C', 'Discreteness_value_S',
    'Heavy_Tailedness_value_C', 'Heavy_Tailedness_value_S',
    # ---------------------------------------------------
    'Rank_element_C', 'Rank_element_S',
    'Max_value_C', 'Max_value_S',
    'Min_value_C', 'Min_value_S',
    # # #----------------
    'Outliers_value_C', 'Outliers_value_S',
    # 'Clusters_element_C', 'Clusters_element_significance_S',
    'MSE_value_C', 'MSE_value_S',
    'MAE_value_C', 'MAE_value_S'
           ]

def getNoisyHeavyTailedness(data, heavy_tailedness, epsilon):
    sensitivity = 0
    for i in range(len(data)):
        copy_data = copy.deepcopy(data)
        copy_data[i] -= 1
        new_heavy_tailedness = kurtosis(copy_data)
        sensitivity = max(sensitivity, abs(new_heavy_tailedness - heavy_tailedness))
    return heavy_tailedness + np.random.laplace(0, sensitivity/epsilon, 1)[0]


for metric in metrics:
    ret1 = 0
    ret2 = 0
    OtherAlgorithmAcc = defaultdict(int)
    for data in result_lists:
        for ei, epsilon in enumerate(cur_epsilon_list):
            target_ei = ei // 2
            cur_epsilon = round(epsilon*0.9, 2)
            heavy_tailedness1 = kurtosis(data)
            if -0.5 <= heavy_tailedness1 <= 0.5:
                filename1 = f'total/v12_{metric}_({0})_{cur_epsilon}_newDT.json'
            if 0.5 < heavy_tailedness1 < 1.5:
                filename1 = f'total/v12_{metric}_({1})_{cur_epsilon}_newDT.json'
            if -1.5 < heavy_tailedness1 < -0.5:
                filename1 = f'total/v12_{metric}_({-1})_{cur_epsilon}_newDT.json'
            if 1.5 <= heavy_tailedness1:
                filename1 = f'total/v12_{metric}_({2})_{cur_epsilon}_newDT.json'
            if heavy_tailedness1 <= -1.5:
                filename1 = f'total/v12_{metric}_({-2})_{cur_epsilon}_newDT.json'

            # noisy_data = runEFPA(data, round(epsilon*0.1, 2))
            heavy_tailedness2 = getNoisyHeavyTailedness(data, heavy_tailedness1, epsilon*0.1) #kurtosis(list(noisy_data))
            if -0.5 <= heavy_tailedness2 <= 0.5:
                filename2 = f'total/v12_{metric}_({0})_{cur_epsilon}_newDT.json'
            if 0.5 < heavy_tailedness2 < 1.5:
                filename2 = f'total/v12_{metric}_({1})_{cur_epsilon}_newDT.json'
            if -1.5 < heavy_tailedness2 < -0.5:
                filename2 = f'total/v12_{metric}_({-1})_{cur_epsilon}_newDT.json'
            if 1.5 <= heavy_tailedness2:
                filename2 = f'total/v12_{metric}_({2})_{cur_epsilon}_newDT.json'
            if heavy_tailedness2 <= -1.5 or math.isnan(heavy_tailedness2):
                filename2 = f'total/v12_{metric}_({-2})_{cur_epsilon}_newDT.json'

            with open(filename1, 'r') as f:
                vectors1 = json.load(f)
            with open(filename2, 'r') as f:
                vectors2 = json.load(f)
            temp = {}
            for algorithm in algorithm_list:
                loss = get_avg_dp_output(data, metric, algorithm, round(cur_epsilon, 2), 200, metrics_type_map[metric])
                temp[algorithm] = loss
            min_key = min(temp, key=temp.get)
            min_key_list = [key for key in algorithm_list if temp[key] <= temp[min_key] * 1.1]
            # vec1 = [1 if al in min_key_list else 0 for al in algorithm_list]
            best_algorithm1 = algorithm_list[vectors1[0].index(max(vectors1[0]))]
            best_algorithm2 = algorithm_list[vectors2[0].index(max(vectors2[0]))]
            ret1 += 1 if best_algorithm1 in min_key_list else 0
            ret2 += 1 if best_algorithm2 in min_key_list else 0
            for algorithm in algorithm_list:
                OtherAlgorithmAcc[algorithm] += 1 if algorithm in min_key_list else 0
    OtherAlgorithmAcc['recommend'] = ret1 / 100
    OtherAlgorithmAcc['noisy_recommend'] = ret2 / 100

    for algorithm in algorithm_list:
        OtherAlgorithmAcc[algorithm] /= 100
    print(metric, OtherAlgorithmAcc)