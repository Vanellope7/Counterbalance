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

def get_curV(data, metric, algorithm):
    metric_func = getattr(metrics_utils, metric)
    return metric_func(data)


metrics = [
    'Max_element_C', 'Max_element_significance_S',
    'Min_element_C', 'Min_element_significance_S',
    'Outliers_element_C', 'Outliers_element_significance_S',
    'Skewness_value_C', 'Skewness_value_S',
    'Discreteness_value_C', 'Discreteness_value_S',
    'Heavy_Tailedness_value_C', 'Heavy_Tailedness_value_S',
    # ----------------
    'Rank_element_C',
    # 'Rank_element_S',
    'Max_value_C', 'Max_value_S',
    'Min_value_C', 'Min_value_S',
    # ----------------
    'Outliers_value_C',
    # 'Outliers_value_S',
    # 'Clusters_element_C', 'Clusters_element_significance_S',
    'MSE_value_C',
    # 'MSE_value_S',
    'MAE_value_C',
    # 'MAE_value_S'
]

num_combinations = 30  # 需要的组合数量
combinations = []

for _ in range(num_combinations):
    # 随机决定这个组合要取多少个元素(1到列表长度)
    k = random.randint(1, 3)
    # 随机选取k个元素
    combination = random.sample(metrics, k)
    combinations.append(combination)

print(combinations)

def getRandomWeightList(num):
    ret = []
    for i in range(num):
        ret.append(random.sample(['low', 'medium', 'high'], 1)[0])
    return ret

weightMap = {
    'low': 1,
    'medium': 2,
    'high': 4,
}

for metrics in combinations:
    ret1 = 0
    ret2 = 0
    OtherAlgorithmAcc = defaultdict(int)
    for data in result_lists:
        for ei, epsilon in enumerate(cur_epsilon_list):
            sum_weight = 0
            weight_list = getRandomWeightList(len(metrics))
            cur_epsilon = round(epsilon*0.9, 2)
            heavy_tailedness1 = kurtosis(data)

            noisy_data = runEFPA(data, round(epsilon*0.1, 2))
            heavy_tailedness2 = kurtosis(list(noisy_data))
            analysis_result = defaultdict(int)
            final_vectors1 = [0]*9
            final_vectors2 = [0]*9
            final_vectors1_list = []
            final_vectors2_list = []
            for mi, metric in enumerate(metrics):
                weight = weightMap[weight_list[mi]]
                sum_weight += weight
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
                    vectors1 = json.load(f)[0]
                    for i in range(len(vectors1)):
                        final_vectors1[i] = final_vectors1[i] + vectors1[i] * weight
                    final_vectors1_list.append(vectors1)

                with open(filename2, 'r') as f:
                    vectors2 = json.load(f)[0]
                    for i in range(len(vectors2)):
                        final_vectors2[i] = final_vectors2[i] + vectors2[i] * weight
                    final_vectors2_list.append(vectors2)
                temp = {}
                for algorithm in algorithm_list:
                    loss = get_avg_dp_output(data, metric, algorithm, round(cur_epsilon, 2), 200, metrics_type_map[metric])
                    if metrics_type_map[metric] == 'O' or metrics_type_map[metric] == 'T':
                        temp[algorithm] = loss * weight
                    else:
                        curV = get_curV(data, metric, algorithm)
                        temp[algorithm] = loss / curV * weight
                    analysis_result[algorithm] = temp[algorithm]

                # min_key = min(temp, key=temp.get)
                # for algorithm in algorithm_list:
                #     if temp[min_key] == 0:
                #         if temp[algorithm] == 0:
                #             analysis_result[algorithm] += 1 * weight
                #         else:
                #             analysis_result[algorithm] += 2 * weight
                #     else:
                #         if math.isnan(temp[algorithm]):
                #             analysis_result[algorithm] += max(temp.values()) / min(temp.values()) * weight
                #         else:
                #             temp[algorithm] /= temp[min_key]
                #             analysis_result[algorithm] += temp[algorithm] * weight
            # print(final_vectors1, analysis_result)
            # for key in analysis_result:
            #     if math.isnan(analysis_result[key]):
            #         print(analysis_result)
            recommendIdx1 = final_vectors1.index(max(final_vectors1))
            recommendIdx2 = final_vectors2.index(max(final_vectors2))
            # for fv1 in final_vectors1_list:
            #     if fv1[recommendIdx1] != max(fv1):
            #         best_algorithm1 = 'Laplace'
            #         break
            # else:
            best_algorithm1 = algorithm_list[recommendIdx1]

            # for fv2 in final_vectors2_list:
            #     if fv2[recommendIdx2] != max(fv2):
            #         best_algorithm2 = 'Laplace'
            #         break
            # else:
            best_algorithm2 = algorithm_list[recommendIdx2]

            ret1 += analysis_result[best_algorithm1] / sum_weight
            ret2 += analysis_result[best_algorithm2] / sum_weight
            for algorithm in algorithm_list:
                OtherAlgorithmAcc[algorithm] += analysis_result[algorithm] / sum_weight
    OtherAlgorithmAcc['recommend'] = ret1 / 100
    OtherAlgorithmAcc['noisy_recommend'] = ret2 / 100

    for algorithm in algorithm_list:
        OtherAlgorithmAcc[algorithm] /= 100
    print(metrics, OtherAlgorithmAcc)



